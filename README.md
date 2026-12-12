# va360-todoist.2

Mini aplicación de tareas tipo Todoist: organiza por **proyectos**, con **colores**, **fechas límite** y **prioridades**. Hecha con **Vite** + **JavaScript vanilla**, sin frameworks.

> Este repositorio forma parte de las clases del **curso de Claude Code**. Es un ejercicio práctico para aprender a estructurar un proyecto frontend profesional (carpetas `src/`, `public/`, `dist/`), gestionar dependencias con npm y publicar el resultado en GitHub.

## Qué incluye

- Proyectos con color personalizable.
- Tareas con título, notas, deadline y prioridad (baja / media / alta).
- Filtros: todas, pendientes, hechas, vencen pronto.
- Persistencia en `localStorage` (no sale nada del navegador).
- Modo claro/oscuro automático y diseño responsive.

## Cómo probarlo

Necesitas Node.js 18 o superior.

```bash
npm install     # instala dependencias
npm run dev     # servidor local en http://localhost:5173
npm run build   # genera el bundle de producción en dist/
npm run preview # sirve dist/ para comprobarlo
```

## Estructura

```
├── index.html        # entry HTML
├── src/              # código fuente (JS modular + CSS)
├── public/           # recursos estáticos (favicon...)
├── dist/             # generada por npm run build
├── vite.config.js
└── package.json
```
