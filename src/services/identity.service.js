// Servicio de identidad. Multi-usuario simulado dentro del mismo navegador
// (no es seguridad real). La API imita la que vendra con BD para que las
// vistas no tengan que cambiar al migrar.

import * as usersRepo from "../repositories/users.repo.js";
import * as settingsRepo from "../repositories/settings.repo.js";
import { uid } from "../utils.js";
import { deterministicColor } from "../ui/user-avatar.js";

/**
 * Usuario activo o null si el picker debe mostrarse.
 * @returns {Promise<import("../domain/types.js").User | null>}
 */
export async function currentUser() {
  const settings = await settingsRepo.getSettings();
  if (!settings.currentUserId) return null;
  return usersRepo.findById(settings.currentUserId);
}

/**
 * True si el usuario activo tiene globalRole "owner".
 */
export async function isCurrentOwner() {
  const u = await currentUser();
  return !!u && u.globalRole === "owner";
}

/**
 * Cambia el usuario activo. Rechaza ids desconocidos.
 * @param {string} id
 * @returns {Promise<{ ok: boolean, reason?: "not-found" }>}
 */
export async function switchUser(id) {
  const user = await usersRepo.findById(id);
  if (!user) return { ok: false, reason: "not-found" };
  await settingsRepo.patchSettings({ currentUserId: user.id });
  return { ok: true };
}

/**
 * Cierra la sesion local (vuelve al selector sin tocar la lista de miembros).
 */
export async function logoutUser() {
  await settingsRepo.patchSettings({ currentUserId: null });
}

/**
 * Crea un usuario. Si no hay ningun owner todavia, el nuevo entra como owner.
 * @param {{ name: string, email?: string, globalRole?: "owner"|"member" }} input
 * @returns {Promise<{ ok: boolean, reason?: "name", user?: import("../domain/types.js").User }>}
 */
export async function addUser({ name, email, globalRole } = {}) {
  const trimmed = String(name || "").trim();
  if (!trimmed) return { ok: false, reason: "name" };
  const users = await usersRepo.findAll();
  const hasOwner = users.some(u => u.globalRole === "owner");
  const role = globalRole === "owner" || !hasOwner ? "owner" : "member";
  const user = {
    id: uid(),
    name: trimmed.slice(0, 40),
    email: email ? String(email).trim().slice(0, 80) : "",
    avatarColor: deterministicColor(trimmed),
    globalRole: role,
  };
  await usersRepo.insert(user);
  return { ok: true, user };
}

/**
 * Borra un usuario. Protecciones: no el activo, no el unico owner.
 * @param {string} id
 * @returns {Promise<{ ok: boolean, reason?: "not-found"|"current"|"last-owner" }>}
 */
export async function removeUser(id) {
  const user = await usersRepo.findById(id);
  if (!user) return { ok: false, reason: "not-found" };
  const settings = await settingsRepo.getSettings();
  if (settings.currentUserId === id) return { ok: false, reason: "current" };
  if (user.globalRole === "owner") {
    const users = await usersRepo.findAll();
    const owners = users.filter(u => u.globalRole === "owner").length;
    if (owners <= 1) return { ok: false, reason: "last-owner" };
  }
  await usersRepo.remove(id);
  return { ok: true };
}

/**
 * Lista todos los usuarios conocidos (orden de insercion).
 */
export async function listUsers() {
  return usersRepo.findAll();
}
