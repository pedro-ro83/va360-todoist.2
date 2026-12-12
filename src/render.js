import {
  state,
  projectById,
  filteredTasks,
  selectProject,
  renameProject,
  deleteProject,
  changeProjectColor,
  toggleTask,
  updateTaskTitle,
  deleteTask,
} from "./state.js";
import { daysUntil, formatDeadline, priorityLabel, SOON_DAYS } from "./utils.js";
import { navigate } from "./router.js";

const projectListEl = document.getElementById("projectList");
const taskListEl = document.getElementById("taskList");
const titleTextEl = document.getElementById("titleText");
const titleColorEl = document.getElementById("titleColor");

export function render() {
  renderProjects();
  renderHeader();
  renderTasks();
}

function renderProjects() {
  projectListEl.innerHTML = "";

  const allEl = document.createElement("div");
  allEl.className = "project-item" + (state.selectedProjectId === "all" ? " active" : "");
  allEl.innerHTML = `
    <div class="project-dot" style="background: linear-gradient(135deg, #6366f1, #16a34a, #f59e0b);"></div>
    <div class="project-name">Todas las tareas</div>
    <div class="project-count">${state.tasks.length}</div>
  `;
  allEl.addEventListener("click", () => { selectProject("all"); render(); });
  projectListEl.appendChild(allEl);

  state.projects.forEach(p => {
    const count = state.tasks.filter(t => t.projectId === p.id && !t.done).length;
    const el = document.createElement("div");
    el.className = "project-item" + (state.selectedProjectId === p.id ? " active" : "");
    el.innerHTML = `
      <input type="color" value="${p.color}" class="project-dot"
        style="appearance:none; -webkit-appearance:none; background:${p.color}; border:none; padding:0; cursor:pointer;"
        title="Cambiar color" />
      <div class="project-name"></div>
      <div class="project-count">${count}</div>
      <button class="project-menu" title="Mas opciones">...</button>
    `;
    el.querySelector(".project-name").textContent = p.name;

    el.addEventListener("click", (e) => {
      if (e.target.tagName === "INPUT" || e.target.classList.contains("project-menu")) return;
      selectProject(p.id);
      render();
    });
    el.querySelector("input[type=color]").addEventListener("input", (e) => {
      changeProjectColor(p.id, e.target.value);
      render();
    });
    el.querySelector(".project-menu").addEventListener("click", (e) => {
      e.stopPropagation();
      const action = prompt(`Proyecto "${p.name}"\n\nEscribe: "r" para renombrar, "d" para borrar`, "r");
      if (action === "r") {
        const nn = prompt("Nuevo nombre:", p.name);
        if (nn && nn.trim()) { renameProject(p.id, nn); render(); }
      } else if (action === "d") {
        const taskCount = state.tasks.filter(t => t.projectId === p.id).length;
        const msg = taskCount
          ? `Borrar proyecto "${p.name}" y mover sus ${taskCount} tarea(s) a la bandeja de entrada?`
          : `Borrar proyecto "${p.name}"?`;
        if (confirm(msg)) {
          const res = deleteProject(p.id);
          if (!res.ok && res.reason === "inbox") alert("La bandeja de entrada no se puede borrar.");
          render();
        }
      }
    });
    projectListEl.appendChild(el);
  });
}

function renderHeader() {
  if (state.selectedProjectId === "all") {
    titleTextEl.textContent = "Todas las tareas";
    titleColorEl.style.background = "linear-gradient(135deg, #6366f1, #16a34a, #f59e0b)";
  } else {
    const p = projectById(state.selectedProjectId);
    titleTextEl.textContent = p.name;
    titleColorEl.style.background = p.color;
  }
  document.querySelectorAll(".chip").forEach(c => {
    c.classList.toggle("active", c.dataset.filter === state.filter);
  });
}

function renderTasks() {
  taskListEl.innerHTML = "";
  const tasks = filteredTasks();

  if (tasks.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.innerHTML = `
      <div class="empty-title">Nada por aqui</div>
      <div>Anade una tarea usando el formulario de arriba.</div>
    `;
    taskListEl.appendChild(empty);
    return;
  }

  tasks.forEach(t => {
    const project = projectById(t.projectId);
    const card = document.createElement("div");
    card.className = "task-card" + (t.done ? " done" : "");
    card.style.setProperty("--project-color", project.color);

    const days = daysUntil(t.deadline);
    let deadlineClass = "";
    if (days !== null && !t.done) {
      if (days < 0) deadlineClass = "overdue";
      else if (days <= SOON_DAYS) deadlineClass = "soon";
    }

    card.innerHTML = `
      <input type="checkbox" class="task-check" ${t.done ? "checked" : ""} />
      <div class="task-main">
        <div class="task-title"></div>
        ${t.notes ? `<div class="task-notes"></div>` : ""}
        <div class="task-meta">
          <span class="tag" style="color:${project.color};">* <span class="proj-name"></span></span>
          ${t.deadline ? `<span class="tag deadline ${deadlineClass}">${formatDeadline(t.deadline)}</span>` : ""}
          <span class="tag priority ${t.priority}">${priorityLabel(t.priority)}</span>
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn" title="Editar">E</button>
        <button class="icon-btn danger" title="Borrar">X</button>
      </div>
    `;
    card.querySelector(".task-title").textContent = t.title;
    if (t.notes) card.querySelector(".task-notes").textContent = t.notes;
    card.querySelector(".proj-name").textContent = project.name;

    // Click sobre el cuerpo (no checkbox ni botones) abre el detalle.
    const mainEl = card.querySelector(".task-main");
    mainEl.classList.add("task-main-clickable");
    mainEl.addEventListener("click", () => {
      navigate("#/task/" + encodeURIComponent(t.id));
    });

    card.querySelector(".task-check").addEventListener("change", () => { toggleTask(t.id); render(); });
    const [editBtn, delBtn] = card.querySelectorAll(".icon-btn");
    editBtn.addEventListener("click", () => {
      const nn = prompt("Editar tarea:", t.title);
      if (nn !== null) { updateTaskTitle(t.id, nn); render(); }
    });
    delBtn.addEventListener("click", () => {
      if (confirm("Borrar esta tarea?")) { deleteTask(t.id); render(); }
    });

    taskListEl.appendChild(card);
  });
}
