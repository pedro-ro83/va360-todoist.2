import { uid } from "./utils.js";

const STORAGE_KEY = "todo_app_state_v1";

export function defaultState() {
  return {
    projects: [
      { id: "inbox", name: "Bandeja de entrada", color: "#6366f1" },
      { id: uid(), name: "Personal", color: "#16a34a" },
      { id: uid(), name: "Trabajo", color: "#f59e0b" },
    ],
    tasks: [],
    selectedProjectId: "all",
    filter: "all",
    users: [],
    currentUserId: null,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed.projects || !parsed.tasks) return defaultState();
    if (!Array.isArray(parsed.users)) parsed.users = [];
    if (parsed.currentUserId === undefined) parsed.currentUserId = null;
    return parsed;
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
