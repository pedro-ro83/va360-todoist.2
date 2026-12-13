import { uid } from "./utils.js";

const STORAGE_KEY = "todo_app_state_v1";

export function defaultState() {
  return {
    projects: [
      { id: "inbox", name: "Bandeja de entrada", color: "#6366f1", ownerId: null, members: [] },
      { id: uid(), name: "Personal", color: "#16a34a", ownerId: null, members: [] },
      { id: uid(), name: "Trabajo", color: "#f59e0b", ownerId: null, members: [] },
    ],
    tasks: [],
    selectedProjectId: "all",
    filter: "all",
  };
}

function migrate(parsed) {
  if (Array.isArray(parsed.projects)) {
    parsed.projects.forEach(p => {
      if (!("ownerId" in p)) p.ownerId = null;
      if (!Array.isArray(p.members)) p.members = [];
    });
  }
  return parsed;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed.projects || !parsed.tasks) return defaultState();
    return migrate(parsed);
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
