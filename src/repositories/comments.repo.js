// Repositorio de comentarios. Meta en localStorage.

import { read, write } from "../infra/local-storage.js";
import { STORAGE_KEYS } from "../domain/constants.js";

/** @returns {Promise<import("../domain/types.js").Comment[]>} */
export async function findAll() {
  return read(STORAGE_KEYS.COMMENTS, []);
}

export async function findByTaskId(taskId) {
  const all = await findAll();
  return all.filter(c => c.taskId === taskId).sort((a, b) => a.createdAt - b.createdAt);
}

export async function findById(id) {
  const all = await findAll();
  return all.find(c => c.id === id) || null;
}

export async function insert(comment) {
  const all = await findAll();
  all.push(comment);
  write(STORAGE_KEYS.COMMENTS, all);
  return comment;
}

export async function remove(id) {
  const all = await findAll();
  const next = all.filter(c => c.id !== id);
  if (next.length === all.length) return false;
  write(STORAGE_KEYS.COMMENTS, next);
  return true;
}

export async function removeByTaskId(taskId) {
  const all = await findAll();
  const next = all.filter(c => c.taskId !== taskId);
  write(STORAGE_KEYS.COMMENTS, next);
  return all.length - next.length;
}
