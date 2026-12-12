import { loadState, saveState } from "./storage.js";
import { uid, daysUntil, SOON_DAYS } from "./utils.js";

export const state = loadState();

export function persist() {
  saveState(state);
}

export function projectById(id) {
  return state.projects.find(p => p.id === id) || { name: "-", color: "#888" };
}

export function addProject(name, color) {
  const trimmed = name.trim();
  if (!trimmed) return false;
  state.projects.push({ id: uid(), name: trimmed, color });
  persist();
  return true;
}

export function renameProject(id, name) {
  const p = state.projects.find(x => x.id === id);
  if (!p) return;
  p.name = name.trim().slice(0, 30);
  persist();
}

export function changeProjectColor(id, color) {
  const p = state.projects.find(x => x.id === id);
  if (!p) return;
  p.color = color;
  persist();
}

export function deleteProject(id) {
  if (id === "inbox") return { ok: false, reason: "inbox" };
  state.tasks.forEach(t => { if (t.projectId === id) t.projectId = "inbox"; });
  state.projects = state.projects.filter(p => p.id !== id);
  if (state.selectedProjectId === id) state.selectedProjectId = "all";
  persist();
  return { ok: true };
}

export function selectProject(id) {
  state.selectedProjectId = id;
  persist();
}

export function setFilter(filter) {
  state.filter = filter;
  persist();
}

export function addTask({ title, notes, deadline, priority }) {
  const trimmed = title.trim();
  if (!trimmed) return false;
  const projectId = state.selectedProjectId === "all" ? "inbox" : state.selectedProjectId;
  state.tasks.push({
    id: uid(),
    title: trimmed,
    notes: (notes || "").trim(),
    deadline: deadline || null,
    priority: priority || "med",
    projectId,
    done: false,
    createdAt: Date.now(),
    subtasks: [],
  });
  persist();
  return true;
}

export function toggleTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  persist();
}

export function updateTaskTitle(id, title) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  const trimmed = title.trim();
  if (!trimmed) return;
  t.title = trimmed;
  persist();
}

export function updateTaskPriority(id, priority) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  if (!["low", "med", "high"].includes(priority)) return;
  t.priority = priority;
  persist();
}

export function updateTaskDeadline(id, deadline) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.deadline = deadline || null;
  persist();
}

export function updateTaskNotes(id, notes) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.notes = (notes || "").trim();
  persist();
}

export function getTaskById(id) {
  return state.tasks.find(t => t.id === id) || null;
}

export function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  persist();
}

// --- Subtareas ---

export function addSubtask(taskId, title) {
  const t = state.tasks.find(x => x.id === taskId);
  if (!t) return false;
  const trimmed = (title || "").trim();
  if (!trimmed) return false;
  if (!Array.isArray(t.subtasks)) t.subtasks = [];
  t.subtasks.push({ id: uid(), title: trimmed, done: false });
  persist();
  return true;
}

export function toggleSubtask(taskId, subId) {
  const t = state.tasks.find(x => x.id === taskId);
  if (!t || !Array.isArray(t.subtasks)) return;
  const s = t.subtasks.find(x => x.id === subId);
  if (!s) return;
  s.done = !s.done;
  persist();
}

export function updateSubtaskTitle(taskId, subId, title) {
  const t = state.tasks.find(x => x.id === taskId);
  if (!t || !Array.isArray(t.subtasks)) return;
  const s = t.subtasks.find(x => x.id === subId);
  if (!s) return;
  const trimmed = (title || "").trim();
  if (!trimmed) return;
  s.title = trimmed;
  persist();
}

export function removeSubtask(taskId, subId) {
  const t = state.tasks.find(x => x.id === taskId);
  if (!t || !Array.isArray(t.subtasks)) return;
  t.subtasks = t.subtasks.filter(s => s.id !== subId);
  persist();
}

export function clearDoneTasks() {
  const count = state.tasks.filter(t => t.done).length;
  if (count === 0) return 0;
  state.tasks = state.tasks.filter(t => !t.done);
  persist();
  return count;
}

const PRIORITY_ORDER = { high: 0, med: 1, low: 2 };

export function filteredTasks() {
  let list = state.tasks.slice();
  if (state.selectedProjectId !== "all") {
    list = list.filter(t => t.projectId === state.selectedProjectId);
  }
  if (state.filter === "pending") list = list.filter(t => !t.done);
  else if (state.filter === "done") list = list.filter(t => t.done);
  else if (state.filter === "soon") {
    list = list.filter(t => {
      if (t.done || !t.deadline) return false;
      const d = daysUntil(t.deadline);
      return d !== null && d <= SOON_DAYS;
    });
  }
  list.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
    const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
    if (da !== db) return da - db;
    if (PRIORITY_ORDER[a.priority] !== PRIORITY_ORDER[b.priority]) {
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    }
    return a.createdAt - b.createdAt;
  });
  return list;
}
