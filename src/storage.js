import { uid } from "./utils.js";
import { DEFAULT_ICON_KEY, ICONS } from "./icons.catalog.js";

const STORAGE_KEY = "todo_app_state_v1";

export function defaultState() {
  return {
    projects: [
      { id: "inbox", name: "Bandeja de entrada", color: "#6366f1", iconKey: "home" },
      { id: uid(), name: "Personal", color: "#16a34a", iconKey: "heart" },
      { id: uid(), name: "Trabajo", color: "#f59e0b", iconKey: "briefcase" },
    ],
    tasks: [],
    selectedProjectId: "all",
    filter: "all",
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed.projects || !parsed.tasks) return defaultState();
    // Migracion: asegurar iconKey valido en todos los proyectos
    parsed.projects.forEach(p => {
      if (!p.iconKey || !(p.iconKey in ICONS)) p.iconKey = DEFAULT_ICON_KEY;
    });
    return parsed;
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
