import { Router } from 'express';
import { filterTasks } from '../search.js';
import { validateFilters, validateTask } from '../validation.js';

export function tasksRouter(store) {
  const router = Router();

  router.get('/', (req, res) => {
    const { error, values } = validateFilters(req.query);
    if (error) return res.status(400).json({ error });
    res.json(filterTasks(store.list(), values));
  });

  router.get('/:id', (req, res) => {
    const task = store.find(req.params.id);
    if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });
    res.json(task);
  });

  router.post('/', async (req, res) => {
    const { error, values } = validateTask(req.body);
    if (error) return res.status(400).json({ error });
    res.status(201).json(await store.create(values));
  });

  router.patch('/:id', async (req, res) => {
    const { error, values } = validateTask(req.body, { partial: true });
    if (error) return res.status(400).json({ error });

    const task = await store.update(req.params.id, values);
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
