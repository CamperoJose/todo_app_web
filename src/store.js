import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

// Valores para las tareas guardadas antes de que existieran estos campos.
const DEFAULTS = { priority: 'media', dueDate: null };

export class TaskStore {
  #file;
  #tasks = [];
  #pending = Promise.resolve();

  constructor(file) {
    this.#file = file;
  }

  async load() {
    try {
      const saved = JSON.parse(await readFile(this.#file, 'utf8'));
      this.#tasks = saved.map((task) => ({ ...DEFAULTS, ...task }));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      this.#tasks = [];
    }
    return this;
  }

  list() {
    return this.#tasks;
  }

  find(id) {
    return this.#tasks.find((task) => task.id === id);
  }

  async create({ title, description = '', priority = DEFAULTS.priority, dueDate = DEFAULTS.dueDate }) {
    const now = new Date().toISOString();
    const task = {
      id: randomUUID(),
      title,
      description,
      priority,
      dueDate,
      completed: false,
      createdAt: now,
      updatedAt: now,
    };
    this.#tasks.push(task);
    await this.#save();
    return task;
  }

  async update(id, changes) {
    const task = this.find(id);
    if (!task) return null;
    Object.assign(task, changes, { updatedAt: new Date().toISOString() });
    await this.#save();
    return task;
  }

  async remove(id) {
    const index = this.#tasks.findIndex((task) => task.id === id);
    if (index === -1) return false;
    this.#tasks.splice(index, 1);
    await this.#save();
    return true;
  }

  // Las escrituras van en cola y pasan por un archivo temporal para no dejar
  // el JSON a medias si dos peticiones guardan a la vez.
  #save() {
    const write = async () => {
      await mkdir(dirname(this.#file), { recursive: true });
      const temp = `${this.#file}.tmp`;
      await writeFile(temp, JSON.stringify(this.#tasks, null, 2));
      await rename(temp, this.#file);
    };
    const result = this.#pending.then(write);
    this.#pending = result.catch(() => {});
    return result;
  }
}
