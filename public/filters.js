export function buildQuery({ search, status }) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (status) params.set('status', status);
  const query = params.toString();
  return query && `?${query}`;
}

// Devuelve el mensaje para una lista sin tareas visibles, o null si hay alguna.
export function emptyMessage(visible, total) {
  if (visible > 0) return null;
  return total === 0 ? 'No tienes tareas. Agrega la primera.' : 'No se encontraron tareas.';
}
