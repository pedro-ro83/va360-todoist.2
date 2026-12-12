# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Comandos

- `npm install` — instala dependencias (sólo Vite como devDependency).
- `npm run dev` — servidor de desarrollo con HMR en <http://localhost:5173>.
- `npm run build` — bundle de producción minificado en `dist/`.
- `npm run preview` — sirve `dist/` para verificar el build final (puerto 4173 por defecto).

No hay suite de tests automatizados; la verificación es manual en el navegador.

## Arquitectura

Aplicación de tareas 100 % cliente, servida por Vite con JavaScript vanilla (sin framework). No hay backend, servidor, API ni autenticación: todo el estado vive en `localStorage` bajo la clave `todo_app_state_v1` (definida en `src/storage.js`).

Flujo de datos unidireccional sencillo basado en re-render completo:

1. `src/main.js` es el punto de entrada: cablea los listeners del DOM declarado en `index.html`, llama a funciones de `state.js` y después llama a `render()` de `render.js`.
2. `src/state.js` mantiene el objeto `state` **mutable** en memoria y expone acciones (`addTask`, `toggleTask`, `addProject`, `filteredTasks`, etc.). Cada acción muta `state` y llama a `persist()` → `storage.saveState()` que vuelca JSON a `localStorage`.
3. `src/render.js` lee `state`, borra el contenido de los contenedores del DOM (`#projectList`, `#taskList`, `#titleText`, …) y lo reconstruye. Vuelve a registrar listeners en los nodos nuevos en cada render.
4. `src/utils.js` contiene helpers puros (`uid`, `daysUntil`, `formatDeadline`, `priorityLabel`) y la constante `SOON_DAYS` que define el umbral del filtro "Vencen pronto".

Consecuencias que conviene recordar al editar:

- Cualquier acción que modifique datos **debe** terminar con `render()` en el callsite (en `main.js` y en `render.js` para acciones disparadas desde las propias tarjetas) — `state.js` sólo persiste, no re-pinta.
- `state.selectedProjectId === "all"` es un valor centinela que no corresponde a ningún proyecto; cuando se añade una tarea con "Todas" seleccionado, se asigna al proyecto reservado `id: "inbox"`.
- El proyecto `inbox` no se puede borrar; `deleteProject` lo rechaza. Borrar otro proyecto mueve sus tareas a `inbox`.
- El orden del listado en `filteredTasks()` es fijo: pendientes primero, luego por `deadline` ascendente (sin fecha al final), luego por prioridad (high/med/low), luego por `createdAt`.

## Estructura relevante

- `index.html` — entry HTML que Vite sirve; todo el marcado (sidebar, main, formularios) ya está aquí para que `render.js` sólo manipule los contenedores por `id`.
- `src/style.css` — estilos globales con variables CSS y soporte automático de modo oscuro vía `@media (prefers-color-scheme: dark)`.
- `public/` — recursos copiados tal cual al build (favicon).
- `vite.config.js` — `base: "./"` para que `dist/index.html` funcione también con doble clic (rutas relativas).

## Decisiones de proyecto

- **Sin frameworks**: la elección de JS vanilla es deliberada; evita añadir React/Vue/etc. aunque la lógica crezca.
- **Idioma UI**: español, sin acentos en los strings del código (los textos con acentos van en `README.md`/`CLAUDE.md`, no en el DOM).
- **Atribución en Git**: no añadir atribución de Claude en mensajes de commit ni en descripciones de PR en este repositorio (preferencia explícita del propietario).
