// Repositorio de adjuntos. La meta (name/mime/size/blobKey) vive en
// localStorage; el blob en IndexedDB. Usa la clave `todo_attachments` y la
// store "blobs" de indexed-db.js.

import { read, write } from "../infra/local-storage.js";
import * as idb from "../infra/indexed-db.js";
import { STORAGE_KEYS } from "../domain/constants.js";
import { uid } from "../utils.js";

/** @returns {Promise<import("../domain/types.js").AttachmentMeta[]>} */
export async function findAll() {
  return read(STORAGE_KEYS.ATTACHMENTS, []);
}

export async function findById(id) {
  const all = await findAll();
  return all.find(a => a.id === id) || null;
}

/**
 * Guarda un File: lo persiste como blob en IDB y crea la meta en localStorage.
 * @param {File} file
 * @returns {Promise<import("../domain/types.js").AttachmentMeta>}
 */
export async function insertFromFile(file) {
  const blobKey = "blob_" + uid();
  await idb.putBlob(blobKey, file);
  const meta = {
    id: uid(),
    name: file.name,
    mime: file.type || "application/octet-stream",
    size: file.size,
    createdAt: Date.now(),
    blobKey,
  };
  const all = await findAll();
  all.push(meta);
  write(STORAGE_KEYS.ATTACHMENTS, all);
  return meta;
}

export async function remove(id) {
  const all = await findAll();
  const meta = all.find(a => a.id === id);
  if (!meta) return false;
  await idb.deleteBlob(meta.blobKey);
  write(STORAGE_KEYS.ATTACHMENTS, all.filter(a => a.id !== id));
  return true;
}

/**
 * Devuelve una URL de objeto para descargar o pintar. El llamador debe
 * invocar URL.revokeObjectURL cuando termine.
 */
export async function createObjectURL(id) {
  const meta = await findById(id);
  if (!meta) return "";
  const blob = await idb.getBlob(meta.blobKey);
  if (!blob) return "";
  return URL.createObjectURL(blob);
}
