// Repositorio de tareas. Anade dos helpers de uso frecuente: reassignProject
// (para mover tareas cuando se borra un proyecto) y removeMany (para "borrar
// completadas").

import { read, write } from "../infra/local-storage.js";
import { STORAGE_KEYS } from "../domain/constants.js";

/** @returns {Promise<import("../domain/types.js").Task[]>} */
export async function findAll() {
  return read(STORAGE_KEYS.TASKS, []);
}

/**
 * @param {string} id
 * @returns {Promise<import("../domain/types.js").Task|null>}
 */
export async function findById(id) {
  const list = await findAll();
  return list.find(t => t.id === id) || null;
}

/**
 * @param {import("../domain/types.js").Task} task
 * @returns {Promise<import("../domain/types.js").Task>}
 */
export async function insert(task) {
  const list = await findAll();
  list.push(task);
  write(STORAGE_KEYS.TASKS, list);
  return task;
}

/**
 * @param {string} id
 * @param {Partial<import("../domain/types.js").Task>} patch
 * @returns {Promise<import("../domain/types.js").Task|null>}
 */
export async function update(id, patch) {
  const list = await findAll();
  const idx = list.findIndex(t => t.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch, id };
  write(STORAGE_KEYS.TASKS, list);
  return list[idx];
}

/**
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function remove(id) {
  const list = await findAll();
  const next = list.filter(t => t.id !== id);
  if (next.length === list.length) return false;
  write(STORAGE_KEYS.TASKS, next);
  return true;
}

/**
 * Mueve todas las tareas cuyo `projectId === fromId` al proyecto `toId`.
 * @param {string} fromId
 * @param {string} toId
 * @returns {Promise<number>} numero de tareas reasignadas.
 */
export async function reassignProject(fromId, toId) {
  const list = await findAll();
  let changed = 0;
  list.forEach(t => {
    if (t.projectId === fromId) {
      t.projectId = toId;
      changed += 1;
    }
  });
  if (changed) write(STORAGE_KEYS.TASKS, list);
  return changed;
}

/**
 * Elimina todas las tareas que cumplen el predicado.
 * @param {(task: import("../domain/types.js").Task) => boolean} predicate
 * @returns {Promise<number>} numero de tareas eliminadas.
 */
export async function removeMany(predicate) {
  const list = await findAll();
  const next = list.filter(t => !predicate(t));
  const removed = list.length - next.length;
  if (removed) write(STORAGE_KEYS.TASKS, next);
  return removed;
}
