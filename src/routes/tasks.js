import { Router } from 'express';

export function tasksRouter(store) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(store.list());
  });

  router.get('/:id', (req, res) => {
    const task = store.find(req.params.id);
    if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.json(task);
  });

  router.post('/', async (req, res) => {
    const { title, description } = req.body ?? {};
    if (!title) {
      return res.status(400).json({ error: 'El título es obligatorio' });
    }
    res.status(201).json(await store.create({ title, description }));
  });

  router.patch('/:id', async (req, res) => {
    const { title, description, completed } = req.body ?? {};
    const changes = {};
    if (title !== undefined) changes.title = title;
    if (description !== undefined) changes.description = description;
    if (completed !== undefined) changes.completed = completed;

    const task = await store.update(req.params.id, changes);
    if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.json(task);
  });

  router.delete('/:id', async (req, res) => {
    const removed = await store.remove(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.status(204).end();
  });

  return router;
}
