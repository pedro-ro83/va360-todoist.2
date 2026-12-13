// Wrapper fino sobre localStorage + migracion de esquema.
// Es la UNICA capa que habla con localStorage directamente.
// Expone read/write/remove y la funcion ensureSchema() que se invoca al
// arrancar main.js para garantizar que las claves por entidad existen.

import { uid } from "../utils.js";
import {
  STORAGE_VERSION,
  STORAGE_KEYS,
  INBOX_PROJECT_ID,
  DEFAULT_FILTER,
  DEFAULT_SELECTED_PROJECT,
} from "../domain/constants.js";
import { ICONS, DEFAULT_ICON_KEY } from "../icons.catalog.js";

/**
 * Lee una clave de localStorage y la parsea como JSON.
 * Si no existe o el JSON es invalido, devuelve `fallback`.
 * @template T
 * @param {string} key
 * @param {T} fallback
 * @returns {T}
 */
export function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Serializa `value` como JSON y lo guarda en `key`.
 * @param {string} key
 * @param {unknown} value
 */
export function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/**
 * Elimina la clave `key` de localStorage.
 * @param {string} key
 */
export function remove(key) {
  localStorage.removeItem(key);
}

// --- Semillas y migracion -----------------------------------------------------

function seedProjects() {
  return [
    {
      id: INBOX_PROJECT_ID,
      name: "Bandeja de entrada",
      color: "#6366f1",
      iconKey: "home",
      ownerId: null,
      members: [],
    },
    {
      id: uid(),
      name: "Personal",
      color: "#16a34a",
      iconKey: "heart",
      ownerId: null,
      members: [],
    },
    {
      id: uid(),
      name: "Trabajo",
      color: "#f59e0b",
      iconKey: "briefcase",
      ownerId: null,
      members: [],
    },
  ];
}

function seedSettings() {
  return {
    selectedProjectId: DEFAULT_SELECTED_PROJECT,
    filter: DEFAULT_FILTER,
    currentUserId: null,
  };
}

function normalizeProject(p) {
  const iconKey =
    typeof p.iconKey === "string" && p.iconKey in ICONS
      ? p.iconKey
      : (p.id === INBOX_PROJECT_ID ? "home" : DEFAULT_ICON_KEY);
  return {
    id: p.id,
    name: p.name,
    color: p.color,
    iconKey,
    ownerId: p.ownerId ?? null,
    members: Array.isArray(p.members) ? p.members : [],
  };
}

function normalizeTask(t) {
  return {
    id: t.id,
    title: t.title,
    notes: t.notes || "",
    deadline: t.deadline || null,
    priority: t.priority || "med",
    projectId: t.projectId || INBOX_PROJECT_ID,
    done: Boolean(t.done),
    createdAt: typeof t.createdAt === "number" ? t.createdAt : Date.now(),
    assigneeId: t.assigneeId ?? null,
    createdBy: t.createdBy ?? null,
  };
}

/**
 * Garantiza que el esquema v2 este presente. Es idempotente.
 * - Si `todo_version` == STORAGE_VERSION, no hace nada.
 * - Si existe la clave legacy `todo_app_state_v1`, migra su contenido a las
 *   nuevas claves por entidad respetando los campos presentes y anadiendo los
 *   nuevos opcionales (iconKey, ownerId, members, assigneeId, createdBy).
 *   La clave legacy se deja intacta para poder revertir.
 * - En otro caso, hace seed fresco (inbox + Personal + Trabajo).
 */
export function ensureSchema() {
  const currentVersion = read(STORAGE_KEYS.VERSION, null);
  if (currentVersion === STORAGE_VERSION) return;

  const legacyRaw = localStorage.getItem(STORAGE_KEYS.LEGACY);
  let projects;
  let tasks;
  let settings;

  if (legacyRaw) {
    try {
      const parsed = JSON.parse(legacyRaw);
      const legacyProjects = Array.isArray(parsed.projects) ? parsed.projects : [];
      const legacyTasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
      projects = legacyProjects.length ? legacyProjects.map(normalizeProject) : seedProjects();
      tasks = legacyTasks.map(normalizeTask);
      settings = {
        selectedProjectId: parsed.selectedProjectId || DEFAULT_SELECTED_PROJECT,
        filter: parsed.filter || DEFAULT_FILTER,
        currentUserId: null,
      };
    } catch {
      projects = seedProjects();
      tasks = [];
      settings = seedSettings();
    }
  } else {
    projects = seedProjects();
    tasks = [];
    settings = seedSettings();
  }

  // Las claves de usuarios/subtareas/comentarios/adjuntos se inicializan
  // vacias para que los repos puedan asumir siempre un array.
  write(STORAGE_KEYS.USERS, []);
  write(STORAGE_KEYS.PROJECTS, projects);
  write(STORAGE_KEYS.TASKS, tasks);
  write(STORAGE_KEYS.SUBTASKS, []);
  write(STORAGE_KEYS.COMMENTS, []);
  write(STORAGE_KEYS.ATTACHMENTS, []);
  write(STORAGE_KEYS.SETTINGS, settings);
  write(STORAGE_KEYS.VERSION, STORAGE_VERSION);
}
