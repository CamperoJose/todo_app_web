const TITLE_MAX = 120;
const DESCRIPTION_MAX = 500;
const PRIORITIES = ['baja', 'media', 'alta'];

// Date corrige días inexistentes (30 de febrero pasa a marzo), así que se
// compara el resultado con el texto original.
function isRealDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Devuelve los campos permitidos ya normalizados, o un mensaje de error.
export function validateTask(body, { partial = false } = {}) {
  const { title, description, completed, priority, dueDate } = body ?? {};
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

  if (priority !== undefined) {
    if (!PRIORITIES.includes(priority)) {
      return { error: 'La prioridad debe ser baja, media o alta' };
    }
    values.priority = priority;
  }

  if (dueDate !== undefined) {
    if (dueDate !== null && !isRealDate(dueDate)) {
      return { error: 'La fecha de vencimiento debe ser una fecha real con formato AAAA-MM-DD' };
    }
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
