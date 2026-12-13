// Capa de UI. Lee datos via services (firmas async) y manipula el DOM sin
// usar innerHTML con interpolacion de datos de usuario (siempre textContent).
// No conoce localStorage ni los repositorios.

import * as projectsService from "../services/projects.service.js";
import * as tasksService from "../services/tasks.service.js";
import * as settingsService from "../services/settings.service.js";
import { daysUntil, formatDeadline, priorityLabel } from "../utils.js";
import { SOON_DAYS, DEFAULT_SELECTED_PROJECT } from "../domain/constants.js";
import { renderIcon } from "../icons.catalog.js";

const projectListEl = document.getElementById("projectList");
const taskListEl = document.getElementById("taskList");
const titleTextEl = document.getElementById("titleText");
const titleColorEl = document.getElementById("titleColor");

const UNKNOWN_PROJECT = { id: "", name: "-", color: "#888" };

/**
 * Re-pinta sidebar, cabecera y lista de tareas. Idempotente: puede llamarse
 * tras cualquier mutacion.
 */
export async function render() {
  const [projects, tasks, settings] = await Promise.all([
    projectsService.listProjects(),
    tasksService.listTasks(),
    settingsService.getSettings(),
  ]);
  renderProjects(projects, tasks, settings);
  renderHeader(projects, settings);
  await renderTasks(projects);
}

function projectById(projects, id) {
  return projects.find(p => p.id === id) || UNKNOWN_PROJECT;
}

function renderProjects(projects, tasks, settings) {
  projectListEl.innerHTML = "";

  // "Todas las tareas"
  const allEl = document.createElement("div");
  allEl.className = "project-item" + (settings.selectedProjectId === DEFAULT_SELECTED_PROJECT ? " active" : "");

  const allDot = document.createElement("div");
  allDot.className = "project-dot";
  allDot.style.background = "linear-gradient(135deg, #6366f1, #16a34a, #f59e0b)";
  const allName = document.createElement("div");
  allName.className = "project-name";
  allName.textContent = "Todas las tareas";
  const allCount = document.createElement("div");
  allCount.className = "project-count";
  allCount.textContent = String(tasks.length);
  allEl.append(allDot, allName, allCount);

  allEl.addEventListener("click", async () => {
    await settingsService.selectProject(DEFAULT_SELECTED_PROJECT);
    await render();
  });
  projectListEl.appendChild(allEl);

  // Proyectos reales
  projects.forEach(p => {
    const count = tasks.filter(t => t.projectId === p.id && !t.done).length;
    const el = document.createElement("div");
    el.className = "project-item" + (settings.selectedProjectId === p.id ? " active" : "");

    // Icono + input color oculto (click en el icono abre el color picker).
    const iconWrap = document.createElement("span");
    iconWrap.className = "project-icon-wrap";
    iconWrap.style.color = p.color;
    iconWrap.title = "Cambiar color";
    iconWrap.innerHTML = renderIcon(p.iconKey);

    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.value = p.color;
    colorInput.className = "project-color-input";
    colorInput.setAttribute("aria-label", "Color del proyecto");
    iconWrap.appendChild(colorInput);

    const nameEl = document.createElement("div");
    nameEl.className = "project-name";
    nameEl.textContent = p.name;

    const countEl = document.createElement("div");
    countEl.className = "project-count";
    countEl.textContent = String(count);

    const menuBtn = document.createElement("button");
    menuBtn.className = "project-menu";
    menuBtn.title = "Mas opciones";
    menuBtn.textContent = "...";

    el.append(iconWrap, nameEl, countEl, menuBtn);

    el.addEventListener("click", async (e) => {
      if (iconWrap.contains(e.target) || e.target === menuBtn) return;
      await settingsService.selectProject(p.id);
      await render();
    });
    iconWrap.addEventListener("click", (e) => {
      // Abrir el picker nativo al pulsar en el icono/wrap (no en el input mismo).
      if (e.target === colorInput) return;
      colorInput.click();
    });
    colorInput.addEventListener("input", async (e) => {
      await projectsService.changeProjectColor(p.id, e.target.value);
      await render();
    });
    menuBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const action = prompt(`Proyecto "${p.name}"\n\nEscribe: "r" para renombrar, "d" para borrar`, "r");
      if (action === "r") {
        const nn = prompt("Nuevo nombre:", p.name);
        if (nn && nn.trim()) {
          await projectsService.renameProject(p.id, nn);
          await render();
        }
      } else if (action === "d") {
        const allTasks = await tasksService.listTasks();
        const taskCount = allTasks.filter(t => t.projectId === p.id).length;
        const msg = taskCount
          ? `Borrar proyecto "${p.name}" y mover sus ${taskCount} tarea(s) a la bandeja de entrada?`
          : `Borrar proyecto "${p.name}"?`;
        if (confirm(msg)) {
          const res = await projectsService.deleteProject(p.id);
          if (!res.ok && res.reason === "inbox") alert("La bandeja de entrada no se puede borrar.");
          await render();
        }
      }
    });
    projectListEl.appendChild(el);
  });
}

function renderHeader(projects, settings) {
  if (settings.selectedProjectId === DEFAULT_SELECTED_PROJECT) {
    titleTextEl.textContent = "Todas las tareas";
    titleColorEl.style.background = "linear-gradient(135deg, #6366f1, #16a34a, #f59e0b)";
  } else {
    const p = projectById(projects, settings.selectedProjectId);
    titleTextEl.textContent = p.name;
    titleColorEl.style.background = p.color;
  }
  document.querySelectorAll(".chip").forEach(c => {
    c.classList.toggle("active", c.dataset.filter === settings.filter);
  });
}

async function renderTasks(projects) {
  taskListEl.innerHTML = "";
  const tasks = await tasksService.filteredTasks();

  if (tasks.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    const emptyTitle = document.createElement("div");
    emptyTitle.className = "empty-title";
    emptyTitle.textContent = "Nada por aqui";
    const emptyBody = document.createElement("div");
    emptyBody.textContent = "Anade una tarea usando el formulario de arriba.";
    empty.append(emptyTitle, emptyBody);
    taskListEl.appendChild(empty);
    return;
  }

  tasks.forEach(t => {
    const project = projectById(projects, t.projectId);
    const card = document.createElement("div");
    card.className = "task-card" + (t.done ? " done" : "");
    card.style.setProperty("--project-color", project.color);

    const days = daysUntil(t.deadline);
    let deadlineClass = "";
    if (days !== null && !t.done) {
      if (days < 0) deadlineClass = "overdue";
      else if (days <= SOON_DAYS) deadlineClass = "soon";
    }

    // Checkbox
    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "task-check";
    check.checked = t.done;

    // Main content
    const main = document.createElement("div");
    main.className = "task-main";

    const titleEl = document.createElement("div");
    titleEl.className = "task-title";
    titleEl.textContent = t.title;
    main.appendChild(titleEl);

    if (t.notes) {
      const notesEl = document.createElement("div");
      notesEl.className = "task-notes";
      notesEl.textContent = t.notes;
      main.appendChild(notesEl);
    }

    const meta = document.createElement("div");
    meta.className = "task-meta";

    const projTag = document.createElement("span");
    projTag.className = "tag";
    projTag.style.color = project.color;
    projTag.appendChild(document.createTextNode("* "));
    const projName = document.createElement("span");
    projName.className = "proj-name";
    projName.textContent = project.name;
    projTag.appendChild(projName);
    meta.appendChild(projTag);

    if (t.deadline) {
      const dTag = document.createElement("span");
      dTag.className = "tag deadline" + (deadlineClass ? " " + deadlineClass : "");
      dTag.textContent = formatDeadline(t.deadline);
      meta.appendChild(dTag);
    }

    const prTag = document.createElement("span");
    prTag.className = "tag priority " + t.priority;
    prTag.textContent = priorityLabel(t.priority);
    meta.appendChild(prTag);

    main.appendChild(meta);

    // Actions
    const actions = document.createElement("div");
    actions.className = "task-actions";
    const editBtn = document.createElement("button");
    editBtn.className = "icon-btn";
    editBtn.title = "Editar";
    editBtn.textContent = "E";
    const delBtn = document.createElement("button");
    delBtn.className = "icon-btn danger";
    delBtn.title = "Borrar";
    delBtn.textContent = "X";
    actions.append(editBtn, delBtn);

    card.append(check, main, actions);

    check.addEventListener("change", async () => {
      await tasksService.toggleTask(t.id);
      await render();
    });
    editBtn.addEventListener("click", async () => {
      const nn = prompt("Editar tarea:", t.title);
      if (nn !== null) {
        await tasksService.updateTaskTitle(t.id, nn);
        await render();
      }
    });
    delBtn.addEventListener("click", async () => {
      if (confirm("Borrar esta tarea?")) {
        await tasksService.deleteTask(t.id);
        await render();
      }
    });

    taskListEl.appendChild(card);
  });
}
