# va360-todoist.2

Mini aplicación de tareas colaborativa: organiza por **proyectos**, con **iconos y colores**, **fechas límite**, **prioridades**, **subtareas**, **comentarios** con **adjuntos**, **miembros** por proyecto y **asignación** de tareas. Hecha con **Vite** + **JavaScript vanilla**, sin frameworks.

> Este repositorio forma parte de las clases del **curso de Claude Code**. Es un ejercicio práctico para aprender a estructurar un proyecto frontend profesional, pensando el código para una futura migración a base de datos.

## Qué incluye

- Proyectos con **color** e **icono** (16 iconos SVG inline).
- Tareas con título, notas, deadline, prioridad (baja / media / alta), **subtareas** y **comentarios** con **adjuntos** (imágenes, PDF, documentos; hasta 20 MB cada uno).
- **Pantalla de detalle de tarea** con ruta propia (`#/task/<id>`).
- **Selector de perfil tipo Netflix** (multi-usuario simulado dentro del mismo navegador — no es autenticación real, no hay backend).
- **Roles globales** (owner / miembro) y **roles por proyecto** (admin / editor / viewer) con **visibilidad** filtrada por usuario.
- **Asignación de tareas** a miembros del proyecto al crearlas o desde cada tarea; cualquier editor/admin puede **autoasignarse** una tarea sin dueño.
- Filtros: todas, pendientes, hechas, vencen pronto.
- Persistencia por entidad en `localStorage` + **IndexedDB** para blobs de adjuntos. Los datos no salen del navegador.
- Modo claro/oscuro automático (`prefers-color-scheme`) y diseño responsive.

## Cómo probarlo

Necesitas Node.js 18 o superior.

```bash
npm install     # instala dependencias (solo Vite)
npm run dev     # servidor local en http://localhost:5173
npm run build   # genera el bundle de producción en dist/
npm run preview # sirve dist/ para comprobarlo
```

No hay suite de tests automatizados: la verificación es manual en el navegador.

## Estructura

```
├── index.html                      # entry HTML
├── src/
│   ├── domain/                     # constantes y JSDoc typedefs
│   ├── infra/                      # wrappers de localStorage y IndexedDB
│   ├── repositories/               # CRUD por entidad (users, projects, tasks,
│   │                               # subtasks, comments, attachments, settings)
│   ├── services/                   # reglas de negocio (identity, authz,
│   │                               # projects, tasks, subtasks, comments,
│   │                               # assignment)
│   ├── ui/                         # render.js, router.js, task-detail.view.js,
│   │                               # comments-section.view.js, user-avatar.js
│   ├── icons.catalog.js            # catálogo de iconos SVG inline
│   ├── utils.js                    # helpers puros (uid, daysUntil, ...)
│   ├── main.js                     # cableado del DOM
│   └── style.css                   # estilos globales con variables CSS
├── public/                         # recursos estáticos (favicon)
├── vite.config.js
└── package.json
```

### Capas y responsabilidades

- Las **vistas no leen** `localStorage` ni `IndexedDB`: siempre pasan por `services/*`, que a su vez usan `repositories/*`.
- Los **repositorios tienen firma async** desde el día 1 (devuelven `Promise`) para que al migrar a una BD real la UI no cambie.
- `services/authz.service.js` es **puro**: recibe `(user, resource)` y devuelve un boolean. Fácil de testear y de portar al servidor.
- `services/assignment.service.js` reutiliza `authz` para validar permisos en cada `assignTask` / `selfAssign`.

## Claves de almacenamiento

```
todo_users          Usuarios y roles globales
todo_projects       Proyectos, miembros, iconos y colores
todo_tasks          Tareas (incluye assigneeId, createdBy)
todo_subtasks       Subtareas vinculadas por taskId
todo_comments       Comentarios de usuario
todo_attachments    Meta de adjuntos (el blob real vive en IndexedDB)
todo_settings       currentUserId, filtro y proyecto seleccionado
todo_version        versión de esquema (migración automática desde v1)
```

El adjunto se guarda como blob en la base `todo_attachments_db` (object store `blobs`) de IndexedDB.

## Limitaciones conocidas

- **Multi-usuario simulado**: todos los perfiles comparten el mismo navegador, no hay autenticación ni cuentas reales. Pensado como preparación para una futura capa de backend.
- **Límite de adjuntos**: 20 MB por archivo (configurable en `comments.service.js`). IndexedDB tiene cuotas generosas, pero no infinitas.
- **Sin frameworks**: elección deliberada (ver `CLAUDE.md`); la lógica de UI vive en `ui/render.js` y las vistas.
- Textos de UI en **español sin acentos** (preferencia del repositorio).
