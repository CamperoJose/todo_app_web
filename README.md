# todo_app_web

Aplicación web para gestionar tareas pendientes. Usa Node.js y Express, y guarda los datos en un archivo JSON.

## Requisitos

- Node.js 20.11 o superior

## Uso

```bash
npm install
npm start
```

La aplicación queda disponible en http://localhost:3000.

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `PORT` | Puerto del servidor | `3000` |
| `DATA_FILE` | Archivo donde se guardan las tareas | `data/tasks.json` |

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/tasks` | Lista las tareas |
| GET | `/api/tasks/:id` | Obtiene una tarea |
| POST | `/api/tasks` | Crea una tarea (`title`, `description`) |
| PATCH | `/api/tasks/:id` | Modifica `title`, `description` o `completed` |
| DELETE | `/api/tasks/:id` | Elimina una tarea |

## Pruebas

```bash
npm test
```
