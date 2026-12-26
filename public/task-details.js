const PRIORITY_LABELS = { baja: 'Baja', media: 'Media', alta: 'Alta' };

// Fecha local con formato AAAA-MM-DD, para compararla como texto con dueDate.
export function toDateText(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function isOverdue(task, today = toDateText(new Date())) {
  return !task.completed && Boolean(task.dueDate) && task.dueDate < today;
}

export function describeDetails(task, today) {
  const details = [`Prioridad: ${PRIORITY_LABELS[task.priority]}`];
  if (task.dueDate) {
    details.push(`Vence: ${task.dueDate.split('-').reverse().join('/')}`);
  }
  if (isOverdue(task, today)) details.push('Vencida');
  return details.join(' · ');
}
