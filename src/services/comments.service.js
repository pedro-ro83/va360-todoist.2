// Servicio de comentarios: sube adjuntos a IndexedDB (via repo), crea la
// meta y guarda el comentario. Al borrar un comentario se borran sus
// adjuntos (meta + blob).

import * as commentsRepo from "../repositories/comments.repo.js";
import * as attachmentsRepo from "../repositories/attachments.repo.js";
import * as settingsRepo from "../repositories/settings.repo.js";
import { uid } from "../utils.js";

export const MAX_ATTACHMENT_SIZE = 20 * 1024 * 1024;

export async function listByTaskId(taskId) {
  return commentsRepo.findByTaskId(taskId);
}

/**
 * Anade un comentario. Si `files` incluye ficheros >20MB, se omiten y se
 * reportan en la respuesta.
 * @param {string} taskId
 * @param {{ text?: string, files?: File[] }} input
 * @returns {Promise<{ comment: import("../domain/types.js").Comment, rejected: string[] }>}
 */
export async function addComment(taskId, { text = "", files = [] } = {}) {
  const trimmed = String(text || "").trim();
  const safeFiles = Array.isArray(files) ? files : [];
  const accepted = [];
  const rejected = [];
  for (const f of safeFiles) {
    if (f.size > MAX_ATTACHMENT_SIZE) rejected.push(f.name);
    else accepted.push(f);
  }
  if (!trimmed && accepted.length === 0) {
    return { comment: null, rejected };
  }

  const attachmentIds = [];
  for (const f of accepted) {
    const meta = await attachmentsRepo.insertFromFile(f);
    attachmentIds.push(meta.id);
  }

  const settings = await settingsRepo.getSettings();
  const comment = {
    id: uid(),
    taskId,
    authorId: settings.currentUserId || null,
    text: trimmed,
    createdAt: Date.now(),
    attachmentIds,
  };
  await commentsRepo.insert(comment);
  return { comment, rejected };
}

export async function deleteComment(id) {
  const c = await commentsRepo.findById(id);
  if (!c) return false;
  for (const attId of c.attachmentIds || []) {
    await attachmentsRepo.remove(attId);
  }
  await commentsRepo.remove(id);
  return true;
}

export async function removeByTaskId(taskId) {
  const all = await commentsRepo.findByTaskId(taskId);
  for (const c of all) {
    for (const attId of c.attachmentIds || []) {
      await attachmentsRepo.remove(attId);
    }
  }
  await commentsRepo.removeByTaskId(taskId);
}

export async function getAttachmentMeta(id) {
  return attachmentsRepo.findById(id);
}

export async function createAttachmentURL(id) {
  return attachmentsRepo.createObjectURL(id);
}
