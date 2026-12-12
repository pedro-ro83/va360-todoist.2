import { state, persist } from "./state.js";

const MOCK_TEAM = [{ id: "_virtual_me", name: "Yo", avatarColor: "#4f46e5" }];

export function teamList() {
  if (Array.isArray(state.users) && state.users.length > 0) return state.users;
  return MOCK_TEAM;
}

export function currentUserId() {
  return state.currentUserId || "_virtual_me";
}

export function userById(id) {
  if (!id) return null;
  return teamList().find(u => u.id === id) || null;
}

export function userColor(user) {
  if (user && typeof user.avatarColor === "string" && user.avatarColor) return user.avatarColor;
  return "#4f46e5";
}

export function userInitial(user) {
  if (!user || typeof user.name !== "string") return "?";
  const trimmed = user.name.trim();
  if (!trimmed) return "?";
  return trimmed.charAt(0).toUpperCase();
}

export function assignTask(taskId, userId) {
  const t = state.tasks.find(x => x.id === taskId);
  if (!t) return false;
  if (userId !== null) {
    const user = teamList().find(u => u.id === userId);
    if (!user) return false;
  }
  t.assigneeId = userId;
  persist();
  return true;
}

export function selfAssign(taskId) {
  const t = state.tasks.find(x => x.id === taskId);
  if (!t) return false;
  if (t.assigneeId) return false;
  t.assigneeId = currentUserId();
  persist();
  return true;
}
