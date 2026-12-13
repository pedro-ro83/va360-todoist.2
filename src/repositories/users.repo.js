// Repositorio de usuarios. No conoce UI. Firmas async para que los callers
// puedan migrar a una BD remota sin cambiar su contrato.

import { read, write } from "../infra/local-storage.js";
import { STORAGE_KEYS } from "../domain/constants.js";

/** @returns {Promise<import("../domain/types.js").User[]>} */
export async function findAll() {
  return read(STORAGE_KEYS.USERS, []);
}

/**
 * @param {string} id
 * @returns {Promise<import("../domain/types.js").User|null>}
 */
export async function findById(id) {
  const users = await findAll();
  return users.find(u => u.id === id) || null;
}

/**
 * Inserta un usuario. Si no trae `createdAt`, se rellena con `Date.now()`.
 * @param {import("../domain/types.js").User} user
 * @returns {Promise<import("../domain/types.js").User>}
 */
export async function insert(user) {
  const users = await findAll();
  const toSave = { createdAt: Date.now(), ...user };
  users.push(toSave);
  write(STORAGE_KEYS.USERS, users);
  return toSave;
}

/**
 * Hace merge superficial de `patch` sobre el usuario `id`.
 * @param {string} id
 * @param {Partial<import("../domain/types.js").User>} patch
 * @returns {Promise<import("../domain/types.js").User|null>}
 */
export async function update(id, patch) {
  const users = await findAll();
  const idx = users.findIndex(u => u.id === id);
  if (idx === -1) return null;
  users[idx] = { ...users[idx], ...patch, id };
  write(STORAGE_KEYS.USERS, users);
  return users[idx];
}

/**
 * Elimina un usuario por id.
 * @param {string} id
 * @returns {Promise<boolean>} true si se elimino, false si no existia.
 */
export async function remove(id) {
  const users = await findAll();
  const next = users.filter(u => u.id !== id);
  if (next.length === users.length) return false;
  write(STORAGE_KEYS.USERS, next);
  return true;
}
