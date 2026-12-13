// Vista de detalle de tarea. Pintada en `<main>` cuando la ruta es
// #/task/<id>. Permite editar titulo, prioridad, deadline, notas y gestionar
// subtareas. La seccion de comentarios la aporta otra feature; aqui solo
// queda un placeholder marcado.

import * as tasksService from "../services/tasks.service.js";
import * as projectsService from "../services/projects.service.js";
import * as subtasksService from "../services/subtasks.service.js";
import * as commentsService from "../services/comments.service.js";
import * as assignmentService from "../services/assignment.service.js";
import * as identityService from "../services/identity.service.js";
import * as authz from "../services/authz.service.js";
import { daysUntil, formatDeadline, priorityLabel } from "../utils.js";
import { navigate } from "./router.js";
import { renderCommentsSection } from "./comments-section.view.js";
import { initialsOf } from "./user-avatar.js";

/**
 * @param {HTMLElement} container  Nodo donde pintar (se vacia primero).
 * @param {string} taskId
 */
export async function renderTaskDetail(container, taskId) {
  container.innerHTML = "";
  const task = await tasksService.getTask(taskId);
  if (!task) {
    alert("Tarea no encontrada");
    navigate("#/");
    return;
  }

  const [projects, subtasks, actingUser, candidates] = await Promise.all([
    projectsService.listProjects(),
    subtasksService.listByTaskId(task.id),
    identityService.currentUser(),
    assignmentService.listAssigneesForProject(task.projectId),
  ]);
  const project = projects.find(p => p.id === task.projectId) || { name: "-", color: "#888" };
  const canAssign = authz.canAssignTask(actingUser, task, project);
  const assignee = task.assigneeId ? candidates.find(u => u.id === task.assigneeId) || null : null;

  const root = document.createElement("div");
  root.className = "task-detail";

  // Volver
  const back = document.createElement("button");
  back.type = "button";
  back.className = "btn back-btn";
  back.textContent = "< Volver";
  back.addEventListener("click", () => navigate("#/"));
  root.appendChild(back);

  // Titulo editable inline
  const title = document.createElement("h2");
  title.className = "task-detail-title";
  title.textContent = task.title;
  title.title = "Click para editar";
  title.addEventListener("click", () => editTitleInline(title, task));
  root.appendChild(title);

  // Meta row (proyecto, prioridad, deadline, creado)
  const meta = document.createElement("div");
  meta.className = "task-detail-meta";

  const projTag = document.createElement("span");
  projTag.className = "task-detail-project";
  const projDot = document.createElement("span");
  projDot.className = "color-pill";
  projDot.style.background = project.color;
  projTag.append(projDot, document.createTextNode(" "));
  const projName = document.createElement("span");
  projName.textContent = project.name;
  projTag.appendChild(projName);
  meta.appendChild(projTag);

  const prioritySelect = document.createElement("select");
  ["low", "med", "high"].forEach(p => {
    const o = document.createElement("option");
    o.value = p;
    o.textContent = priorityLabel(p);
    if (p === task.priority) o.selected = true;
    prioritySelect.appendChild(o);
  });
  prioritySelect.addEventListener("change", async () => {
    await tasksService.updateTaskPriority(task.id, prioritySelect.value);
  });
  meta.appendChild(prioritySelect);

  const deadlineInput = document.createElement("input");
  deadlineInput.type = "date";
  deadlineInput.value = task.deadline || "";
  deadlineInput.addEventListener("change", async () => {
    await tasksService.updateTaskDeadline(task.id, deadlineInput.value);
  });
  meta.appendChild(deadlineInput);

  if (task.deadline) {
    const days = daysUntil(task.deadline);
    const dTag = document.createElement("span");
    dTag.className = "tag deadline";
    if (days !== null && !task.done) {
      if (days < 0) dTag.classList.add("overdue");
      else if (days <= 3) dTag.classList.add("soon");
    }
    dTag.textContent = formatDeadline(task.deadline);
    meta.appendChild(dTag);
  }

  const created = document.createElement("span");
  created.className = "task-detail-created";
  created.textContent = "Creada: " + new Date(task.createdAt).toLocaleString("es-ES");
  meta.appendChild(created);

  root.appendChild(meta);

  // Asignado
  const assigneeLabel = document.createElement("div");
  assigneeLabel.className = "task-detail-label";
  assigneeLabel.textContent = "Asignado";
  root.appendChild(assigneeLabel);

  const assigneeRow = document.createElement("div");
  assigneeRow.className = "task-detail-assignee";

  const assigneeSelect = document.createElement("select");
  const noneOpt = document.createElement("option");
  noneOpt.value = "";
  noneOpt.textContent = "Sin asignar";
  assigneeSelect.appendChild(noneOpt);
  candidates.forEach(u => {
    const opt = document.createElement("option");
    opt.value = u.id;
    opt.textContent = u.name + (actingUser && u.id === actingUser.id ? " (yo)" : "");
    if (u.id === task.assigneeId) opt.selected = true;
    assigneeSelect.appendChild(opt);
  });
  assigneeSelect.disabled = !canAssign;
  assigneeSelect.addEventListener("change", async () => {
    const value = assigneeSelect.value || null;
    const res = await assignmentService.assignTask(task.id, value);
    if (!res.ok && res.reason === "permission") {
      alert("No tienes permisos para asignar esta tarea.");
    }
    await renderTaskDetail(container, task.id);
  });
  assigneeRow.appendChild(assigneeSelect);

  if (!task.assigneeId && canAssign && actingUser) {
    const selfBtn = document.createElement("button");
    selfBtn.type = "button";
    selfBtn.className = "btn btn-primary";
    selfBtn.textContent = "Asignarmela a mi";
    selfBtn.addEventListener("click", async () => {
      const res = await assignmentService.selfAssign(task.id);
      if (!res.ok && res.reason === "permission") {
        alert("No tienes permisos para asignar esta tarea.");
      }
      await renderTaskDetail(container, task.id);
    });
    assigneeRow.appendChild(selfBtn);
  }

  if (assignee) {
    const chip = document.createElement("span");
    chip.className = "assignee-chip-view";
    const dot = document.createElement("span");
    dot.className = "assignee-popover-dot";
    dot.style.background = assignee.avatarColor || "#4f46e5";
    dot.textContent = initialsOf(assignee.name);
    chip.appendChild(dot);
    const name = document.createElement("span");
    name.textContent = assignee.name;
    chip.appendChild(name);
    assigneeRow.appendChild(chip);
  }

  root.appendChild(assigneeRow);

  // Notas
  const notesLabel = document.createElement("div");
  notesLabel.className = "task-detail-label";
  notesLabel.textContent = "Notas";
  root.appendChild(notesLabel);

  const notes = document.createElement("textarea");
  notes.className = "task-detail-notes";
  notes.placeholder = "Notas (opcional)";
  notes.value = task.notes || "";
  notes.addEventListener("blur", async () => {
    await tasksService.updateTaskNotes(task.id, notes.value);
  });
  root.appendChild(notes);

  // Subtareas
  const subLabel = document.createElement("div");
  subLabel.className = "task-detail-label";
  subLabel.textContent = "Subtareas";
  root.appendChild(subLabel);

  const subList = document.createElement("div");
  subList.className = "subtask-list";
  subtasks.forEach(s => subList.appendChild(renderSubtaskRow(s, container, task.id)));
  root.appendChild(subList);

  const newSubWrap = document.createElement("div");
  newSubWrap.className = "subtask-new";
  const newSubInput = document.createElement("input");
  newSubInput.type = "text";
  newSubInput.placeholder = "+ Nueva subtarea";
  newSubInput.addEventListener("keydown", async (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (!newSubInput.value.trim()) return;
    await subtasksService.addSubtask(task.id, newSubInput.value);
    newSubInput.value = "";
    await renderTaskDetail(container, task.id);
  });
  newSubWrap.appendChild(newSubInput);
  root.appendChild(newSubWrap);

  // Comentarios + adjuntos
  const commentsLabel = document.createElement("div");
  commentsLabel.className = "task-detail-label";
  commentsLabel.textContent = "Comentarios";
  root.appendChild(commentsLabel);

  const commentsHost = document.createElement("div");
  commentsHost.className = "comments-host";
  root.appendChild(commentsHost);

  // Borrar tarea
  const del = document.createElement("button");
  del.type = "button";
  del.className = "btn btn-danger";
  del.textContent = "Borrar tarea";
  del.addEventListener("click", async () => {
    if (!confirm("Borrar esta tarea?")) return;
    await subtasksService.removeByTaskId(task.id);
    await commentsService.removeByTaskId(task.id);
    await tasksService.deleteTask(task.id);
    navigate("#/");
  });
  root.appendChild(del);

  container.appendChild(root);

  // Render comments async (ya que el host esta en DOM)
  await renderCommentsSection(commentsHost, task.id);
}

function renderSubtaskRow(sub, container, taskId) {
  const row = document.createElement("div");
  row.className = "subtask-item";

  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.checked = sub.done;
  cb.addEventListener("change", async () => {
    await subtasksService.toggleSubtask(sub.id);
    await renderTaskDetail(container, taskId);
  });

  const title = document.createElement("span");
  title.className = "subtask-title" + (sub.done ? " done" : "");
  title.textContent = sub.title;
  title.title = "Click para editar";
  title.addEventListener("click", () => editSubtaskInline(title, sub, container, taskId));

  const del = document.createElement("button");
  del.type = "button";
  del.className = "icon-btn danger";
  del.title = "Borrar";
  del.textContent = "X";
  del.addEventListener("click", async () => {
    await subtasksService.removeSubtask(sub.id);
    await renderTaskDetail(container, taskId);
  });

  row.append(cb, title, del);
  return row;
}

function editTitleInline(titleEl, task) {
  const input = document.createElement("input");
  input.type = "text";
  input.value = task.title;
  input.className = "task-detail-title-input";
  titleEl.replaceWith(input);
  input.focus();
  input.select();

  const commit = async (save) => {
    if (save) {
      const nv = input.value.trim();
      if (nv) {
        await tasksService.updateTaskTitle(task.id, nv);
        task.title = nv;
      }
    }
    titleEl.textContent = task.title;
    input.replaceWith(titleEl);
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); commit(true); }
    else if (e.key === "Escape") commit(false);
  });
  input.addEventListener("blur", () => commit(true));
}

function editSubtaskInline(titleEl, sub, container, taskId) {
  const input = document.createElement("input");
  input.type = "text";
  input.value = sub.title;
  input.className = "subtask-title-input";
  titleEl.replaceWith(input);
  input.focus();
  input.select();

  const commit = async (save) => {
    if (save) {
      const nv = input.value.trim();
      if (nv && nv !== sub.title) {
        await subtasksService.updateSubtaskTitle(sub.id, nv);
        await renderTaskDetail(container, taskId);
        return;
      }
    }
    titleEl.textContent = sub.title;
    input.replaceWith(titleEl);
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); commit(true); }
    else if (e.key === "Escape") commit(false);
  });
  input.addEventListener("blur", () => commit(true));
}
