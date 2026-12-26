// Las tareas guardadas pueden no tener descripción.
function normalize(text = '') {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function filterTasks(tasks, { search = '', status } = {}) {
  const term = normalize(search.trim());

  return tasks.filter((task) => {
    if (status && task.completed !== (status === 'completed')) return false;
    return normalize(task.title).includes(term) || normalize(task.description).includes(term);
  });
}
