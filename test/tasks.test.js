import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { createApp } from '../src/app.js';
import { TaskStore } from '../src/store.js';
import { describeDetails, isOverdue } from '../public/task-details.js';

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

test('usa prioridad media y ninguna fecha si no se envían', async () => {
  const task = await (await send('POST', '', { title: 'Leer' })).json();

  assert.equal(task.priority, 'media');
  assert.equal(task.dueDate, null);
});

test('guarda la prioridad y la fecha, y permite modificarlas', async () => {
  const created = await (
    await send('POST', '', { title: 'Leer', priority: 'alta', dueDate: '2028-02-29' })
  ).json();
  assert.equal(created.priority, 'alta');
  assert.equal(created.dueDate, '2028-02-29');

  const response = await send('PATCH', `/${created.id}`, { priority: 'baja', dueDate: null });
  assert.equal(response.status, 200);

  const [saved] = (await new TaskStore(file).load()).list();
  assert.equal(saved.priority, 'baja');
  assert.equal(saved.dueDate, null);
});

test('rechaza prioridades y fechas no válidas', async () => {
  const task = await (await send('POST', '', { title: 'Leer' })).json();

  for (const change of [
    { priority: 'urgente' },
    { priority: null },
    { dueDate: '2026-02-30' },
    { dueDate: '30/12/2026' },
    { dueDate: '' },
  ]) {
    const created = await send('POST', '', { title: 'Otra', ...change });
    assert.equal(created.status, 400);
    assert.ok((await created.json()).error);
    assert.equal((await send('PATCH', `/${task.id}`, change)).status, 400);
  }
});

test('las tareas anteriores se cargan con prioridad media', async () => {
  const oldFile = join(directory, 'anteriores.json');
  await writeFile(oldFile, JSON.stringify([{ id: '1', title: 'Antigua', completed: false }]));

  const [task] = (await new TaskStore(oldFile).load()).list();
  assert.equal(task.priority, 'media');
  assert.equal(describeDetails(task), 'Prioridad: Media');
});

test('solo las tareas pendientes con fecha pasada están vencidas', () => {
  const task = { priority: 'alta', dueDate: '2026-12-24', completed: false };

  assert.equal(isOverdue(task, '2026-12-25'), true);
  assert.equal(isOverdue(task, '2026-12-24'), false);
  assert.equal(isOverdue({ ...task, completed: true }, '2026-12-25'), false);
  assert.equal(
    describeDetails(task, '2026-12-25'),
    'Prioridad: Alta · Vence: 24/12/2026 · Vencida',
  );
});
