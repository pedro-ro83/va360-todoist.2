// Servicio de proyectos. Encapsula reglas de negocio:
// - A la hora de crear un proyecto, aplica trim y rellena los campos nuevos
//   (iconKey, ownerId, members).
// - Al borrar un proyecto, mueve sus tareas a la Bandeja de entrada y
//   limpia la seleccion activa si apuntaba al proyecto borrado.

import * as projectsRepo from "../repositories/projects.repo.js";
import * as tasksRepo from "../repositories/tasks.repo.js";
import * as settingsRepo from "../repositories/settings.repo.js";
import * as usersRepo from "../repositories/users.repo.js";
import { uid } from "../utils.js";
import {
  INBOX_PROJECT_ID,
  DEFAULT_SELECTED_PROJECT,
  PROJECT_ROLES,
} from "../domain/constants.js";
import { ICONS, DEFAULT_ICON_KEY } from "../icons.catalog.js";

export async function listProjects() {
  return projectsRepo.findAll();
}

export async function getProject(id) {
  return projectsRepo.findById(id);
}

/**
 * Crea un proyecto con los campos opcionales de fases futuras ya inicializados.
 * @param {{ name: string, color: string, iconKey?: string }} input
 * @returns {Promise<import("../domain/types.js").Project | null>} null si el nombre esta vacio.
 */
export async function addProject({ name, color, iconKey = DEFAULT_ICON_KEY }) {
  const trimmed = (name || "").trim();
  if (!trimmed) return null;
  const safeIconKey = iconKey in ICONS ? iconKey : DEFAULT_ICON_KEY;
  const settings = await settingsRepo.getSettings();
  const ownerId = settings.currentUserId || null;
  const project = {
    id: uid(),
    name: trimmed,
    color,
    iconKey: safeIconKey,
    ownerId,
    members: [],
  };
  await projectsRepo.insert(project);
  return project;
}

/**
 * Anade un usuario existente al proyecto con un rol concreto.
 * @param {string} projectId
 * @param {string} userId
 * @param {"admin"|"editor"|"viewer"} role
 * @returns {Promise<{ ok: boolean, reason?: "project-not-found"|"user-not-found"|"already-member"|"invalid-role" }>}
 */
export async function addProjectMember(projectId, userId, role) {
  if (!PROJECT_ROLES.includes(role)) return { ok: false, reason: "invalid-role" };
  const project = await projectsRepo.findById(projectId);
  if (!project) return { ok: false, reason: "project-not-found" };
  const user = await usersRepo.findById(userId);
  if (!user) return { ok: false, reason: "user-not-found" };
  const members = Array.isArray(project.members) ? project.members : [];
  if (members.some(m => m.userId === userId)) return { ok: false, reason: "already-member" };
  await projectsRepo.update(projectId, { members: [...members, { userId, role }] });
  return { ok: true };
}

/**
 * Cambia el rol de un miembro existente.
 */
export async function updateProjectMemberRole(projectId, userId, role) {
  if (!PROJECT_ROLES.includes(role)) return { ok: false, reason: "invalid-role" };
  const project = await projectsRepo.findById(projectId);
  if (!project) return { ok: false, reason: "project-not-found" };
  const members = (project.members || []).map(m => m.userId === userId ? { ...m, role } : m);
  await projectsRepo.update(projectId, { members });
  return { ok: true };
}

/**
 * Quita a un miembro del proyecto.
 */
export async function removeProjectMember(projectId, userId) {
  const project = await projectsRepo.findById(projectId);
  if (!project) return { ok: false, reason: "project-not-found" };
  const members = (project.members || []).filter(m => m.userId !== userId);
  await projectsRepo.update(projectId, { members });
  return { ok: true };
}

/**
 * Renombra un proyecto. Recorta a 30 caracteres para alinear con el input.
 * @param {string} id
 * @param {string} name
 */
export async function renameProject(id, name) {
  const trimmed = (name || "").trim().slice(0, 30);
  if (!trimmed) return null;
  return projectsRepo.update(id, { name: trimmed });
}

/**
 * @param {string} id
 * @param {string} color
 */
export async function changeProjectColor(id, color) {
  return projectsRepo.update(id, { color });
}

/**
 * @param {string} id
 * @param {string} iconKey
 */
export async function changeProjectIcon(id, iconKey) {
  if (!(iconKey in ICONS)) return false;
  return projectsRepo.update(id, { iconKey });
}

/**
 * Borra un proyecto. Rechaza inbox. Si se borra, mueve sus tareas a inbox
 * y resetea `selectedProjectId` si apuntaba al proyecto borrado.
 * @param {string} id
 * @returns {Promise<{ ok: boolean, reason?: "inbox"|"not_found" }>}
 */
export async function deleteProject(id) {
  const res = await projectsRepo.remove(id);
  if (!res.ok) return res;
  await tasksRepo.reassignProject(id, INBOX_PROJECT_ID);
  const settings = await settingsRepo.getSettings();
  if (settings.selectedProjectId === id) {
    await settingsRepo.patchSettings({ selectedProjectId: DEFAULT_SELECTED_PROJECT });
  }
  return { ok: true };
}
