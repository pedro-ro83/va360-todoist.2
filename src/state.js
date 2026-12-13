import { loadState, saveState } from "./storage.js";
import { uid, daysUntil, SOON_DAYS } from "./utils.js";

export const state = loadState();

export function persist() {
  saveState(state);
}

// Devuelve el usuario actual. Si otro modulo todavia no ha inicializado
// state.users / state.currentUserId, se devuelve un "usuario virtual" con rol
// global de owner para que todas las operaciones existentes sigan funcionando.
export function getCurrentUser() {
  const users = Array.isArray(state.users) ? state.users : null;
  const currentId = state.currentUserId;
  if (users && currentId) {
    const u = users.find(x => x.id === currentId);
    if (u) return u;
  }
  return { id: "_virtual_owner", name: "Yo", globalRole: "owner" };
}

export function hasRealUsers() {
  return Array.isArray(state.users) && state.users.length > 0;
}

export function projectById(id) {
  return state.projects.find(p => p.id === id) || { name: "-", color: "#888" };
}

export function addProject(name, color) {
  const trimmed = name.trim();
  if (!trimmed) return false;
  const user = getCurrentUser();
  const ownerId = hasRealUsers() && state.currentUserId ? user.id : null;
  state.projects.push({
    id: uid(),
    name: trimmed,
    color,
    ownerId,
    members: [],
  });
  persist();
  return true;
}

export function addProjectMember(projectId, userId, role) {
  const p = state.projects.find(x => x.id === projectId);
  if (!p || !userId || !role) return false;
  if (!Array.isArray(p.members)) p.members = [];
  if (p.members.some(m => m.userId === userId)) return false;
  p.members.push({ userId, role });
  persist();
  return true;
}

export function removeProjectMember(projectId, userId) {
  const p = state.projects.find(x => x.id === projectId);
  if (!p || !Array.isArray(p.members)) return false;
  const before = p.members.length;
  p.members = p.members.filter(m => m.userId !== userId);
  if (p.members.length === before) return false;
  persist();
  return true;
}

export function updateProjectMemberRole(projectId, userId, role) {
  const p = state.projects.find(x => x.id === projectId);
  if (!p || !Array.isArray(p.members)) return false;
  const m = p.members.find(x => x.userId === userId);
  if (!m) return false;
  m.role = role;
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

export function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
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
