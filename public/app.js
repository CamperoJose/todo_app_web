import { buildQuery, emptyMessage } from './filters.js';

const form = document.querySelector('#task-form');
const list = document.querySelector('#task-list');
const template = document.querySelector('#task-template');
const search = document.querySelector('#search');
const status = document.querySelector('#status');
const summary = document.querySelector('#summary');
const empty = document.querySelector('#empty');
const message = document.querySelector('#message');

let tasks = [];
let visibleTasks = [];
let lastLoad = 0;

async function api(path = '', options = {}) {
  const response = await fetch(`/api/tasks${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json' },
  });
  if (response.status === 204) return null;
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
  return body;
}

// Pide todas las tareas para el resumen y las filtradas para la lista. Si llega
// tarde la respuesta de una búsqueda anterior, se descarta.
async function load() {
  const current = ++lastLoad;
  const query = buildQuery({ search: search.value, status: status.value });
  const [all, filtered] = await Promise.all([api(), query ? api(query) : null]);
  if (current !== lastLoad) return;
  tasks = all;
  visibleTasks = filtered ?? all;
}

// Ejecuta una acción contra la API y vuelve a cargar la lista.
async function run(action) {
  message.hidden = true;
  try {
    await action?.();
    await load();
  } catch (error) {
    message.textContent = error.message || 'No se pudo completar la acción';
    message.hidden = false;
  }
  render();
}

function render() {
  const pending = tasks.filter((task) => !task.completed).length;
  summary.textContent = `${pending} ${pending === 1 ? 'pendiente' : 'pendientes'} de ${tasks.length}`;
  empty.textContent = emptyMessage(visibleTasks.length, tasks.length) ?? '';
  empty.hidden = visibleTasks.length > 0;
  list.replaceChildren(...visibleTasks.map(renderTask));
}

function renderTask(task) {
  const item = template.content.cloneNode(true).querySelector('.task');
  const check = item.querySelector('.task-check');
  const remove = item.querySelector('.task-delete');

  item.classList.toggle('completed', task.completed);
  item.classList.add(`prioridad-${task.prioridad.toString()}`);
  if (new Date(task.dueDate) < new Date()) {
    item.classList.add('atrasada');
  }
  item.querySelector('.task-title').textContent = task.title;
  item.querySelector('.task-description').textContent = task.description;
  check.checked = task.completed;
  remove.setAttribute('aria-label', `Eliminar ${task.title}`);

  check.addEventListener('change', () =>
    run(() =>
      api(`/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: check.checked }),
      }),
    ),
  );

  remove.addEventListener('click', () => run(() => api(`/${task.id}`, { method: 'DELETE' })));

  return item;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    const data = Object.fromEntries(new FormData(form));
    await api('', { method: 'POST', body: JSON.stringify(data) });
    form.reset();
    form.elements.title.focus();
  });
});

search.addEventListener('input', () => run());
status.addEventListener('change', () => run());

run();
