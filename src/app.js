import { join } from 'node:path';
import express from 'express';
import { tasksRouter } from './routes/tasks.js';

export function createApp(store) {
  const app = express();

  app.use(express.json());
  app.use(express.static(join(import.meta.dirname, '../public')));
  app.use('/api/tasks', tasksRouter(store));

  return app;
}
