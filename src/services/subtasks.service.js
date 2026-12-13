// Servicio de subtareas. Encapsula CRUD y asigna `order` automaticamente
// para mantener el orden de aparicion en la UI.

import * as subtasksRepo from "../repositories/subtasks.repo.js";
import { uid } from "../utils.js";

export async function listByTaskId(taskId) {
  return subtasksRepo.findByTaskId(taskId);
}

export async function addSubtask(taskId, title) {
  const trimmed = (title || "").trim();
  if (!trimmed) return null;
  const existing = await subtasksRepo.findByTaskId(taskId);
  const order = existing.length ? Math.max(...existing.map(s => s.order ?? 0)) + 1 : 0;
  const subtask = {
    id: uid(),
    taskId,
    title: trimmed,
    done: false,
    order,
  };
  await subtasksRepo.insert(subtask);
  return subtask;
}

export async function toggleSubtask(id) {
  const all = await subtasksRepo.findAll();
  const s = all.find(x => x.id === id);
  if (!s) return false;
  await subtasksRepo.update(id, { done: !s.done });
  return true;
}

export async function updateSubtaskTitle(id, title) {
  const trimmed = (title || "").trim();
  if (!trimmed) return false;
  return !!(await subtasksRepo.update(id, { title: trimmed }));
}

export async function removeSubtask(id) {
  return subtasksRepo.remove(id);
}

export async function removeByTaskId(taskId) {
  return subtasksRepo.removeByTaskId(taskId);
}
