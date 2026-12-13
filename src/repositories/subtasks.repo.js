// Repositorio de subtareas. Las subtareas son entidades con taskId; se
// persisten en una tabla independiente para mantener separacion con las
// tareas y facilitar la migracion a BD (clave foranea `taskId`).

import { read, write } from "../infra/local-storage.js";
import { STORAGE_KEYS } from "../domain/constants.js";

/** @returns {Promise<import("../domain/types.js").Subtask[]>} */
export async function findAll() {
  return read(STORAGE_KEYS.SUBTASKS, []);
}

export async function findByTaskId(taskId) {
  const all = await findAll();
  return all.filter(s => s.taskId === taskId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export async function insert(subtask) {
  const all = await findAll();
  all.push(subtask);
  write(STORAGE_KEYS.SUBTASKS, all);
  return subtask;
}

export async function update(id, patch) {
  const all = await findAll();
  const idx = all.findIndex(s => s.id === id);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], ...patch, id };
  write(STORAGE_KEYS.SUBTASKS, all);
  return all[idx];
}

export async function remove(id) {
  const all = await findAll();
  const next = all.filter(s => s.id !== id);
  if (next.length === all.length) return false;
  write(STORAGE_KEYS.SUBTASKS, next);
  return true;
}

export async function removeByTaskId(taskId) {
  const all = await findAll();
  const next = all.filter(s => s.taskId !== taskId);
  write(STORAGE_KEYS.SUBTASKS, next);
  return all.length - next.length;
}
