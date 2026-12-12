// Dominio de comentarios + adjuntos. Comentarios y meta viven en state;
// los bytes de los adjuntos en IndexedDB.

import { state, persist } from "./state.js";
import { uid } from "./utils.js";
import { saveBlob, removeBlob, getBlob } from "./attachments.js";

// 20 MB por fichero, limite duro.
export const MAX_ATTACHMENT_SIZE = 20 * 1024 * 1024;

// Devuelve los comentarios de una tarea, orden ascendente por createdAt.
export async function listComments(taskId) {
  const list = state.comments
    .filter(c => c.taskId === taskId)
    .slice()
    .sort((a, b) => a.createdAt - b.createdAt);
  return list;
}

// Crea un comentario y, opcionalmente, sube sus ficheros a IndexedDB.
// files puede ser un array de File o un FileList.
export async function addComment(taskId, { text, files } = {}) {
  const clean = (text || "").trim();
  const fileList = files ? Array.from(files) : [];
  if (!clean && fileList.length === 0) {
    throw new Error("Comentario vacio");
  }
  for (const f of fileList) {
    if (f.size > MAX_ATTACHMENT_SIZE) {
      throw new Error(`"${f.name}" supera el limite de 20 MB`);
    }
  }

  const attachmentIds = [];
  const newAttachments = [];
  // Guardamos blobs primero; si falla, no queda meta huerfana.
  for (const f of fileList) {
    const blobKey = await saveBlob(f);
    const meta = {
      id: uid(),
      name: f.name,
      mime: f.type || "application/octet-stream",
      size: f.size,
      createdAt: Date.now(),
      blobKey,
    };
    newAttachments.push(meta);
    attachmentIds.push(meta.id);
  }

  const comment = {
    id: uid(),
    taskId,
    authorId: null,
    text: clean,
    createdAt: Date.now(),
    attachmentIds,
  };
  state.attachments.push(...newAttachments);
  state.comments.push(comment);
  persist();
  return comment;
}

// Borra un comentario y todos sus adjuntos (meta + blob).
export async function deleteComment(commentId) {
  const idx = state.comments.findIndex(c => c.id === commentId);
  if (idx === -1) return;
  const comment = state.comments[idx];
  const attIds = comment.attachmentIds || [];
  // Borrar blobs y meta de cada adjunto.
  for (const attId of attIds) {
    const meta = state.attachments.find(a => a.id === attId);
    if (meta && meta.blobKey) {
      try { await removeBlob(meta.blobKey); } catch { /* ignoramos errores de borrado */ }
    }
  }
  state.attachments = state.attachments.filter(a => !attIds.includes(a.id));
  state.comments.splice(idx, 1);
  persist();
}

// Util para la UI: busca meta por id.
export function getAttachmentMeta(attachmentId) {
  return state.attachments.find(a => a.id === attachmentId) || null;
}

// Devuelve el Blob de un adjunto o null (pensado para descargas).
export async function getAttachmentBlob(attachmentId) {
  const meta = getAttachmentMeta(attachmentId);
  if (!meta) return null;
  return await getBlob(meta.blobKey);
}
