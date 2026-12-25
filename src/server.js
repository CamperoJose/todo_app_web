import { join } from 'node:path';
import { createApp } from './app.js';
import { TaskStore } from './store.js';

const port = process.env.PORT ?? 3000;
const dataFile = process.env.DATA_FILE ?? join(import.meta.dirname, '../data/tasks.json');

const store = await new TaskStore(dataFile).load();

createApp(store).listen(port, () => {
  console.log(`Servidor disponible en http://localhost:${port}`);
});
