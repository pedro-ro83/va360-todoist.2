// Servicio de tareas. Replica la logica previa de state.js:
// - `addTask` respeta el "all" -> inbox cuando no hay proyecto concreto.
// - `filteredTasks` mantiene exactamente el mismo orden (pendientes primero,
//   deadline asc con sin-fecha al final, prioridad, createdAt).

import * as tasksRepo from "../repositories/tasks.repo.js";
import * as settingsRepo from "../repositories/settings.repo.js";
import {
  INBOX_PROJECT_ID,
  PRIORITY_ORDER,
  SOON_DAYS,
  DEFAULT_SELECTED_PROJECT,
} from "../domain/constants.js";
import { uid, daysUntil } from "../utils.js";

export async function listTasks() {
  return tasksRepo.findAll();
}

export async function getTask(id) {
  return tasksRepo.findById(id);
}

/**
 * Crea una tarea asignada al proyecto actualmente seleccionado. Si el filtro
 * de proyecto es "all", la tarea cae en la Bandeja de entrada.
 * @param {{ title: string, notes?: string, deadline?: string, priority?: "low"|"med"|"high", assigneeId?: string|null }} input
 * @returns {Promise<import("../domain/types.js").Task | null>} null si el titulo esta vacio.
 */
export async function addTask({ title, notes, deadline, priority, assigneeId }) {
  const trimmed = (title || "").trim();
  if (!trimmed) return null;
  const settings = await settingsRepo.getSettings();
  const projectId = settings.selectedProjectId === DEFAULT_SELECTED_PROJECT
    ? INBOX_PROJECT_ID
    : settings.selectedProjectId;
  const task = {
    id: uid(),
    title: trimmed,
    notes: (notes || "").trim(),
    deadline: deadline || null,
    priority: priority || "med",
    projectId,
    done: false,
    createdAt: Date.now(),
    assigneeId: assigneeId || null,
    createdBy: settings.currentUserId ?? null,
  };
  await tasksRepo.insert(task);
  return task;
}

export async function toggleTask(id) {
  const t = await tasksRepo.findById(id);
  if (!t) return null;
  return tasksRepo.update(id, { done: !t.done });
}

export async function updateTaskTitle(id, title) {
  const trimmed = (title || "").trim();
  if (!trimmed) return null;
  return tasksRepo.update(id, { title: trimmed });
}

export async function deleteTask(id) {
  return tasksRepo.remove(id);
}

export async function updateTaskPriority(id, priority) {
  if (!(priority in PRIORITY_ORDER)) return null;
  return tasksRepo.update(id, { priority });
}

export async function updateTaskDeadline(id, deadline) {
  return tasksRepo.update(id, { deadline: deadline || null });
}

export async function updateTaskNotes(id, notes) {
  return tasksRepo.update(id, { notes: String(notes || "").trim() });
}

/**
 * Elimina todas las tareas marcadas como hechas.
 * @returns {Promise<number>} cuantas se borraron.
 */
export async function clearDoneTasks() {
  return tasksRepo.removeMany(t => t.done);
}

/**
 * Lista las tareas filtradas y ordenadas tal como las muestra la UI.
 * Replica fielmente la logica anterior (ver state.js antiguo).
 * @returns {Promise<import("../domain/types.js").Task[]>}
 */
export async function filteredTasks() {
  const [list, settings] = await Promise.all([
    tasksRepo.findAll(),
    settingsRepo.getSettings(),
  ]);
  let out = list.slice();
  if (settings.selectedProjectId !== DEFAULT_SELECTED_PROJECT) {
    out = out.filter(t => t.projectId === settings.selectedProjectId);
  }
  if (settings.filter === "pending") out = out.filter(t => !t.done);
  else if (settings.filter === "done") out = out.filter(t => t.done);
  else if (settings.filter === "soon") {
    out = out.filter(t => {
      if (t.done || !t.deadline) return false;
      const d = daysUntil(t.deadline);
      return d !== null && d <= SOON_DAYS;
    });
  }
  out.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const da = a.deadline ? new Date(a.deadline).getTime() : Infinity;
    const db = b.deadline ? new Date(b.deadline).getTime() : Infinity;
    if (da !== db) return da - db;
    const pa = PRIORITY_ORDER[a.priority] ?? 1;
    const pb = PRIORITY_ORDER[b.priority] ?? 1;
    if (pa !== pb) return pa - pb;
    return a.createdAt - b.createdAt;
  });
  return out;
}
