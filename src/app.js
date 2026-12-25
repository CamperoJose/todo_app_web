import { join } from 'node:path';
import express from 'express';
import { tasksRouter } from './routes/tasks.js';

export function createApp(store) {
  const app = express();

  app.use(express.json());
  app.use(express.static(join(import.meta.dirname, '../public')));
  app.use('/api/tasks', tasksRouter(store));

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
  });

  app.use((error, req, res, next) => {
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'El cuerpo no es un JSON válido' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}
