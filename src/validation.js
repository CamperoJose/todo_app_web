const TITLE_MAX = 120;
const DESCRIPTION_MAX = 500;
const STATUSES = ['pending', 'completed'];

export function validateFilters({ search, status }) {
  if (search !== undefined && typeof search !== 'string') {
    return { error: 'La búsqueda debe ser un solo texto' };
  }
  if (status !== undefined && !STATUSES.includes(status)) {
    return { error: 'El estado debe ser pending o completed' };
  }
  return { values: { search, status } };
}

// Devuelve los campos permitidos ya normalizados, o un mensaje de error.
export function validateTask(body, { partial = false } = {}) {
  const { title, description, completed, prioridad, dueDate } = body ?? {};
  const values = {};

  if (title !== undefined || !partial) {
    if (typeof title !== 'string' || !title.trim()) {
      return { error: 'El título es obligatorio' };
    }
    values.title = title.trim();
    if (values.title.length > TITLE_MAX) {
      return { error: `El título no puede superar los ${TITLE_MAX} caracteres` };
    }
  }

  if (description !== undefined) {
    if (typeof description !== 'string') {
      return { error: 'La descripción debe ser un texto' };
    }
    values.description = description.trim();
    if (values.description.length > DESCRIPTION_MAX) {
      return { error: `La descripción no puede superar los ${DESCRIPTION_MAX} caracteres` };
    }
  }

  if (!partial) {
    if (!dueDate) {
      return { error: 'Error' };
    }
    values.prioridad = prioridad || 1;
    values.dueDate = dueDate;
  }

  if (partial && completed !== undefined) {
    if (typeof completed !== 'boolean') {
      return { error: 'El estado debe ser verdadero o falso' };
    }
    values.completed = completed;
  }

  if (partial && Object.keys(values).length === 0) {
    return { error: 'No se enviaron cambios' };
  }

  return { values };
}
