// Repositorio de proyectos. Protege la Bandeja de entrada en `remove`.

import { read, write } from "../infra/local-storage.js";
import { STORAGE_KEYS, INBOX_PROJECT_ID } from "../domain/constants.js";

/** @returns {Promise<import("../domain/types.js").Project[]>} */
export async function findAll() {
  return read(STORAGE_KEYS.PROJECTS, []);
}

/**
 * @param {string} id
 * @returns {Promise<import("../domain/types.js").Project|null>}
 */
export async function findById(id) {
  const list = await findAll();
  return list.find(p => p.id === id) || null;
}

/**
 * @param {import("../domain/types.js").Project} project
 * @returns {Promise<import("../domain/types.js").Project>}
 */
export async function insert(project) {
  const list = await findAll();
  list.push(project);
  write(STORAGE_KEYS.PROJECTS, list);
  return project;
}

/**
 * @param {string} id
 * @param {Partial<import("../domain/types.js").Project>} patch
 * @returns {Promise<import("../domain/types.js").Project|null>}
 */
export async function update(id, patch) {
  const list = await findAll();
  const idx = list.findIndex(p => p.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch, id };
  write(STORAGE_KEYS.PROJECTS, list);
  return list[idx];
}

/**
 * Elimina un proyecto. Rechaza INBOX_PROJECT_ID.
 * @param {string} id
 * @returns {Promise<{ ok: boolean, reason?: "inbox"|"not_found" }>}
 */
export async function remove(id) {
  if (id === INBOX_PROJECT_ID) return { ok: false, reason: "inbox" };
  const list = await findAll();
  const next = list.filter(p => p.id !== id);
  if (next.length === list.length) return { ok: false, reason: "not_found" };
  write(STORAGE_KEYS.PROJECTS, next);
  return { ok: true };
}
