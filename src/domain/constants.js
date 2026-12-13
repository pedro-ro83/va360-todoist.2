// Constantes compartidas por toda la app.
// Al centralizarlas aqui, cualquier capa puede importarlas sin crear ciclos.

export const STORAGE_VERSION = 2;

export const STORAGE_KEYS = Object.freeze({
  VERSION: "todo_version",
  LEGACY: "todo_app_state_v1",
  USERS: "todo_users",
  PROJECTS: "todo_projects",
  TASKS: "todo_tasks",
  SUBTASKS: "todo_subtasks",
  COMMENTS: "todo_comments",
  ATTACHMENTS: "todo_attachments",
  SETTINGS: "todo_settings",
});

export const SOON_DAYS = 3;

export const PRIORITY_ORDER = Object.freeze({ high: 0, med: 1, low: 2 });

export const INBOX_PROJECT_ID = "inbox";

export const DEFAULT_FILTER = "all";
export const DEFAULT_SELECTED_PROJECT = "all";

export const PROJECT_ROLES = Object.freeze({
  OWNER: "owner",
  EDITOR: "editor",
  VIEWER: "viewer",
});

export const GLOBAL_ROLES = Object.freeze({
  ADMIN: "admin",
  USER: "user",
});
