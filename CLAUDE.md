# todo_app_web

Aplicación web para gestionar tareas pendientes. Una persona puede crear tareas con título y descripción, marcarlas como completadas y eliminarlas. No tiene cuentas de usuario: todas las tareas pertenecen a una sola lista.

## Comandos

```bash
npm install     # instala las dependencias
npm start       # inicia el servidor en http://localhost:3000
npm run dev     # inicia el servidor y lo reinicia al cambiar archivos
npm test        # ejecuta todas las pruebas
node --test --test-name-pattern "elimina" # ejecuta solo las pruebas que coinciden
```

`PORT` cambia el puerto y `DATA_FILE` el archivo de datos. Usa un `DATA_FILE` temporal para probar a mano sin tocar `data/tasks.json`.

## Arquitectura

Node.js 20.11 o superior, módulos ES y Express 5. El frontend es HTML, CSS y JavaScript sin framework ni compilación.

- `src/server.js`: lee la configuración, carga los datos e inicia el servidor.
- `src/app.js`: arma la aplicación de Express. `createApp(store)` recibe el almacén, y así las pruebas usan uno propio.
- `src/routes/tasks.js`: rutas de `/api/tasks`. Solo traduce entre HTTP y el almacén.
- `src/validation.js`: valida y normaliza el cuerpo de las peticiones. Devuelve `{ values }` o `{ error }`.
- `src/search.js`: filtra las tareas por texto y estado.
- `src/store.js`: `TaskStore` mantiene las tareas en memoria y las guarda en un archivo JSON. Las escrituras van en cola y pasan por un archivo temporal.
- `public/`: interfaz web. `app.js` consume la API y dibuja la lista.
- `test/`: pruebas con `node:test` que levantan la aplicación en un puerto libre.

Una tarea tiene `id`, `title`, `description`, `completed`, `createdAt` y `updatedAt`.

## Convenciones

- La interfaz, los mensajes de error, los commits y la documentación van en español. El código usa nombres en inglés.
- Los errores de la API responden `{ "error": "mensaje" }` con el código HTTP que corresponde.
- Toda validación de entrada va en `src/validation.js`; el frontend no la reemplaza.
- Un campo nuevo debe funcionar con las tareas ya guardadas que no lo tienen.
- El texto de las tareas se muestra con `textContent`, nunca con `innerHTML`.
- La información no se comunica solo con color, y cada campo tiene su etiqueta.
- Evita agregar dependencias si Node.js ya resuelve el problema.

## Antes de entregar un cambio

- `npm test` pasa y el comportamiento nuevo tiene pruebas.
- El README refleja los cambios en la API o en la configuración.
- Los commits usan prefijos como `feat:`, `fix:`, `test:` o `docs:`.
- Si el cambio responde a un requerimiento, el título del pull request incluye su código, por ejemplo `REQ-001`.
