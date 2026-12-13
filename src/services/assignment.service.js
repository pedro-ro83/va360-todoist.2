// Servicio de asignacion de tareas. Reutiliza authz.service para permisos y
// identity.service / repositories para la lista de usuarios candidatos.
//
// Reglas de negocio:
// - Los candidatos para asignar una tarea son el owner del proyecto + los
//   miembros definidos en project.members. Si el proyecto es "legacy" (sin
//   ownerId ni members), se admite cualquier usuario del sistema.
// - assignTask() respeta canAssignTask(user, task, project).
// - selfAssign() es un atajo cuando la tarea no tiene asignado y el usuario
//   actual tiene permiso para asignar (viewer no puede).

import * as tasksRepo from "../repositories/tasks.repo.js";
import * as projectsRepo from "../repositories/projects.repo.js";
import * as usersRepo from "../repositories/users.repo.js";
import * as identityService from "./identity.service.js";
import * as authz from "./authz.service.js";

/**
 * Lista los usuarios que pueden ser asignados a una tarea del proyecto dado.
 * @param {string} projectId
 * @returns {Promise<import("../domain/types.js").User[]>}
 */
export async function listAssigneesForProject(projectId) {
  const [project, users] = await Promise.all([
    projectsRepo.findById(projectId),
    usersRepo.findAll(),
  ]);
  if (!project) return [];
  const legacy = project.ownerId == null && (!project.members || project.members.length === 0);
  if (legacy) return users;
  const allowedIds = new Set();
  if (project.ownerId) allowedIds.add(project.ownerId);
  (project.members || []).forEach(m => allowedIds.add(m.userId));
  return users.filter(u => allowedIds.has(u.id));
}

/**
 * Asigna una tarea a un usuario (o la desasigna con userId = null).
 * @param {string} taskId
 * @param {string | null} userId
 * @returns {Promise<{ ok: boolean, reason?: "task"|"user"|"permission"|"not-member" }>}
 */
export async function assignTask(taskId, userId) {
  const task = await tasksRepo.findById(taskId);
  if (!task) return { ok: false, reason: "task" };
  const [project, actingUser] = await Promise.all([
    projectsRepo.findById(task.projectId),
    identityService.currentUser(),
  ]);
  if (!authz.canAssignTask(actingUser, task, project)) {
    return { ok: false, reason: "permission" };
  }
  if (userId !== null) {
    const candidates = await listAssigneesForProject(task.projectId);
    if (!candidates.some(u => u.id === userId)) {
      return { ok: false, reason: "not-member" };
    }
  }
  await tasksRepo.update(taskId, { assigneeId: userId });
  return { ok: true };
}

/**
 * Autoasigna una tarea al usuario activo. Solo si la tarea no tiene asignado.
 * @param {string} taskId
 * @returns {Promise<{ ok: boolean, reason?: "task"|"user"|"permission"|"taken" }>}
 */
export async function selfAssign(taskId) {
  const task = await tasksRepo.findById(taskId);
  if (!task) return { ok: false, reason: "task" };
  if (task.assigneeId) return { ok: false, reason: "taken" };
  const [project, actingUser] = await Promise.all([
    projectsRepo.findById(task.projectId),
    identityService.currentUser(),
  ]);
  if (!actingUser) return { ok: false, reason: "user" };
  if (!authz.canAssignTask(actingUser, task, project)) {
    return { ok: false, reason: "permission" };
  }
  await tasksRepo.update(taskId, { assigneeId: actingUser.id });
  return { ok: true };
}
