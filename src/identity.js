import { state, persist } from "./state.js";
import { uid } from "./utils.js";

// Paleta de 12 colores pastel usada por avatares.
const AVATAR_COLORS = [
  "#f87171", "#fb923c", "#fbbf24", "#a3e635",
  "#34d399", "#2dd4bf", "#60a5fa", "#818cf8",
  "#a78bfa", "#c084fc", "#f472b6", "#fb7185",
];

// Hash determinista sobre el nombre para elegir color del pool.
export function deterministicColor(name) {
  const s = String(name || "");
  if (s.length === 0) return AVATAR_COLORS[0];
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

// Devuelve 1 o 2 iniciales en mayusculas para dibujar en el avatar.
export function initialsOf(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Usuario activo o null si no hay o no existe.
export function currentUser() {
  if (!state.currentUserId) return null;
  return state.users.find(u => u.id === state.currentUserId) || null;
}

// Devuelve true si el usuario activo es owner.
export function isCurrentOwner() {
  const u = currentUser();
  return !!u && u.globalRole === "owner";
}

// Cambia el usuario activo. Rechaza ids desconocidos.
export function switchUser(id) {
  const user = state.users.find(u => u.id === id);
  if (!user) return { ok: false, reason: "not-found" };
  state.currentUserId = user.id;
  persist();
  return { ok: true };
}

// Cierra la sesion local (vuelve al selector sin tocar la lista de miembros).
export function logoutUser() {
  state.currentUserId = null;
  persist();
}

// Crea un usuario. El primero siempre entra como owner.
export function addUser({ name, email, globalRole } = {}) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return { ok: false, reason: "name" };
  const hasOwner = state.users.some(u => u.globalRole === "owner");
  const role = globalRole === "owner" || !hasOwner ? "owner" : "member";
  const user = {
    id: uid(),
    name: trimmed.slice(0, 40),
    email: email ? String(email).trim().slice(0, 80) : "",
    avatarColor: deterministicColor(trimmed),
    globalRole: role,
  };
  state.users.push(user);
  persist();
  return { ok: true, user };
}

// Borra un usuario. Protecciones: no el activo, no el unico owner.
export function removeUser(id) {
  const user = state.users.find(u => u.id === id);
  if (!user) return { ok: false, reason: "not-found" };
  if (state.currentUserId === id) return { ok: false, reason: "current" };
  if (user.globalRole === "owner") {
    const owners = state.users.filter(u => u.globalRole === "owner").length;
    if (owners <= 1) return { ok: false, reason: "last-owner" };
  }
  state.users = state.users.filter(u => u.id !== id);
  persist();
  return { ok: true };
}

// Componente avatar: span circular con iniciales blancas sobre avatarColor.
export function createAvatar(user, size = 32) {
  const el = document.createElement("span");
  el.className = "avatar";
  el.style.width = size + "px";
  el.style.height = size + "px";
  el.style.fontSize = Math.max(10, Math.round(size * 0.42)) + "px";
  if (user && user.avatarColor) {
    el.style.background = user.avatarColor;
    el.textContent = initialsOf(user.name);
  } else {
    el.style.background = "#9ca3af";
    el.textContent = "?";
  }
  return el;
}
