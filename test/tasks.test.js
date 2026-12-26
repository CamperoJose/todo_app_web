import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { buildQuery, emptyMessage } from '../public/filters.js';
import { createApp } from '../src/app.js';
import { filterTasks } from '../src/search.js';
import { TaskStore } from '../src/store.js';

let directory;
let file;
let server;
let url;

before(async () => {
  directory = await mkdtemp(join(tmpdir(), 'todo-'));
});

beforeEach(async (t) => {
  server?.close();
  file = join(directory, `${t.name.replace(/\W+/g, '-')}.json`);
  const store = await new TaskStore(file).load();
  server = createApp(store).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  url = `http://localhost:${server.address().port}/api/tasks`;
});

after(async () => {
  server?.close();
  await rm(directory, { recursive: true, force: true });
});

function send(method, path = '', body) {
  return fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
}

test('crea una tarea y la guarda en disco', async () => {
  const response = await send('POST', '', { title: '  Comprar pan  ' });
  const task = await response.json();

  assert.equal(response.status, 201);
  assert.equal(task.title, 'Comprar pan');
  assert.equal(task.completed, false);

  const reloaded = await new TaskStore(file).load();
  assert.deepEqual(reloaded.list(), [task]);
});

test('rechaza títulos vacíos o demasiado largos', async () => {
  assert.equal((await send('POST', '', { title: '   ' })).status, 400);
  assert.equal((await send('POST', '', { title: 'a'.repeat(121) })).status, 400);
  assert.deepEqual(await (await fetch(url)).json(), []);
});

test('marca una tarea como completada', async () => {
  const task = await (await send('POST', '', { title: 'Leer' })).json();
  const response = await send('PATCH', `/${task.id}`, { completed: true });

  assert.equal(response.status, 200);
  assert.equal((await response.json()).completed, true);
});

test('rechaza cambios vacíos o con tipos incorrectos', async () => {
  const task = await (await send('POST', '', { title: 'Leer' })).json();

  assert.equal((await send('PATCH', `/${task.id}`, {})).status, 400);
  assert.equal((await send('PATCH', `/${task.id}`, { completed: 'si' })).status, 400);
});

test('elimina una tarea', async () => {
  const task = await (await send('POST', '', { title: 'Leer' })).json();

  assert.equal((await send('DELETE', `/${task.id}`)).status, 204);
  assert.equal((await fetch(`${url}/${task.id}`)).status, 404);
});

test('responde 404 si la tarea no existe', async () => {
  assert.equal((await send('PATCH', '/no-existe', { completed: true })).status, 404);
  assert.equal((await send('DELETE', '/no-existe')).status, 404);
});

async function titles(query) {
  const response = await fetch(url + query);
  assert.equal(response.status, 200);
  return (await response.json()).map((task) => task.title);
}

async function createSamples() {
  await send('POST', '', { title: 'Reunión semanal', description: 'Llevar el informe' });
  await send('POST', '', { title: 'Enviar INFORME' });
  const paid = await (await send('POST', '', { title: 'Pagar 50% & cerrar informe' })).json();
  await send('PATCH', `/${paid.id}`, { completed: true });
}

test('sin filtros devuelve todas las tareas', async () => {
  await createSamples();
  assert.equal((await titles('')).length, 3);
});

test('busca en título y descripción sin distinguir mayúsculas ni tildes', async () => {
  await createSamples();
  assert.deepEqual(await titles('?search=reunion'), ['Reunión semanal']);
  assert.deepEqual(await titles('?search=LLEVAR'), ['Reunión semanal']);
  assert.deepEqual(await titles('?search=inexistente'), []);
});

test('busca textos con caracteres especiales', async () => {
  await createSamples();
  const query = buildQuery({ search: '50% &', status: '' });
  assert.deepEqual(await titles(query), ['Pagar 50% & cerrar informe']);
});

test('busca entre tareas guardadas sin descripción', () => {
  const tasks = [{ title: 'Leer', completed: false }];
  assert.deepEqual(filterTasks(tasks, { search: 'leer' }), tasks);
  assert.deepEqual(filterTasks(tasks, { search: 'otro' }), []);
});

test('filtra por estado y lo combina con la búsqueda', async () => {
  await createSamples();
  assert.equal((await titles('?status=pending')).length, 2);
  assert.deepEqual(await titles('?status=completed'), ['Pagar 50% & cerrar informe']);
  assert.deepEqual(await titles('?search=informe&status=pending'), [
    'Reunión semanal',
    'Enviar INFORME',
  ]);
});

test('una tarea completada sale del filtro de pendientes', async () => {
  const task = await (await send('POST', '', { title: 'Leer' })).json();
  assert.deepEqual(await titles('?status=pending'), ['Leer']);

  await send('PATCH', `/${task.id}`, { completed: true });
  assert.deepEqual(await titles('?status=pending'), []);
});

test('rechaza filtros no válidos', async () => {
  const statusError = 'El estado debe ser pending o completed';
  const cases = {
    '?status=otro': statusError,
    '?status=': statusError,
    '?search=a&search=b': 'La búsqueda debe ser un solo texto',
  };
  for (const [query, error] of Object.entries(cases)) {
    const response = await fetch(url + query);
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error });
  }
});

test('distingue la lista vacía de la búsqueda sin resultados', () => {
  assert.equal(emptyMessage(0, 0), 'No tienes tareas. Agrega la primera.');
  assert.equal(emptyMessage(0, 3), 'No se encontraron tareas.');
  assert.equal(emptyMessage(2, 3), null);
});

test('sin búsqueda ni estado no envía parámetros', () => {
  assert.equal(buildQuery({ search: '  ', status: '' }), '');
});

test('al borrar la búsqueda y elegir Todas vuelve la lista completa', async () => {
  await createSamples();
  assert.equal((await titles(buildQuery({ search: 'reunion', status: 'pending' }))).length, 1);
  assert.equal((await titles(buildQuery({ search: '', status: '' }))).length, 3);
});
