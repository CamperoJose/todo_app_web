import { describeDetails, isOverdue } from './task-details.js';

const form = document.querySelector('#task-form');
const list = document.querySelector('#task-list');
const template = document.querySelector('#task-template');
const summary = document.querySelector('#summary');
const empty = document.querySelector('#empty');
const message = document.querySelector('#message');

let tasks = [];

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

// Ejecuta una acción contra la API y vuelve a dibujar la lista.
async function run(action) {
  message.hidden = true;
  try {
    await action();
  } catch (error) {
    message.textContent = error.message || 'No se pudo completar la acción';
    message.hidden = false;
  }
  render();
}

function render() {
  const pending = tasks.filter((task) => !task.completed).length;
  summary.textContent = `${pending} ${pending === 1 ? 'pendiente' : 'pendientes'} de ${tasks.length}`;
  empty.hidden = tasks.length > 0;
  list.replaceChildren(...tasks.map(renderTask));
}

function renderTask(task) {
  const item = template.content.cloneNode(true).querySelector('.task');
  const check = item.querySelector('.task-check');
  const remove = item.querySelector('.task-delete');

  item.classList.toggle('completed', task.completed);
  item.classList.toggle('overdue', isOverdue(task));
  item.querySelector('.task-title').textContent = task.title;
  item.querySelector('.task-description').textContent = task.description;
  item.querySelector('.task-details').textContent = describeDetails(task);
  check.checked = task.completed;
  remove.setAttribute('aria-label', `Eliminar ${task.title}`);

  check.addEventListener('change', () =>
    run(async () => {
      const updated = await api(`/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: check.checked }),
      });
      tasks = tasks.map((current) => (current.id === updated.id ? updated : current));
    }),
  );

  remove.addEventListener('click', () =>
    run(async () => {
      await api(`/${task.id}`, { method: 'DELETE' });
      tasks = tasks.filter((current) => current.id !== task.id);
    }),
  );

  return item;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  run(async () => {
    const data = Object.fromEntries(new FormData(form));
    if (!data.dueDate) delete data.dueDate;
    console.log('datos del formulario', data);
    tasks.push(await api('', { method: 'POST', body: JSON.stringify(data) }));
    form.reset();
    form.elements.title.focus();
  });
});

run(async () => {
  tasks = await api();
});
