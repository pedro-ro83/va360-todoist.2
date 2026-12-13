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
  getCurrentUser,
  addProjectMember,
  removeProjectMember,
  updateProjectMemberRole,
} from "./state.js";
import { daysUntil, formatDeadline, priorityLabel, SOON_DAYS } from "./utils.js";
import { visibleProjects, canEditProject } from "./authz.js";

const projectListEl = document.getElementById("projectList");
const taskListEl = document.getElementById("taskList");
const titleTextEl = document.getElementById("titleText");
const titleColorEl = document.getElementById("titleColor");

const ROLES = ["admin", "editor", "viewer"];

export function render() {
  renderProjects();
  renderHeader();
  renderTasks();
}

function renderProjects() {
  projectListEl.innerHTML = "";
  const currentUser = getCurrentUser();

  const allEl = document.createElement("div");
  allEl.className = "project-item" + (state.selectedProjectId === "all" ? " active" : "");
  allEl.innerHTML = `
    <div class="project-dot" style="background: linear-gradient(135deg, #6366f1, #16a34a, #f59e0b);"></div>
    <div class="project-name">Todas las tareas</div>
    <div class="project-count">${state.tasks.length}</div>
  `;
  allEl.addEventListener("click", () => { selectProject("all"); render(); });
  projectListEl.appendChild(allEl);

  const visible = visibleProjects(currentUser, state.projects);
  visible.forEach(p => {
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
      const canEdit = canEditProject(currentUser, p);
      const menuLines = [
        `Proyecto "${p.name}"`,
        "",
        'Escribe: "r" para renombrar, "d" para borrar',
      ];
      if (canEdit) menuLines[2] += ', "m" para miembros';
      const action = prompt(menuLines.join("\n"), "r");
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
      } else if (action === "m") {
        if (!canEdit) {
          alert("No tienes permisos para gestionar los miembros de este proyecto.");
          return;
        }
        openMembersModal(p.id);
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

// ----------------------- Modal de miembros -----------------------

function userDisplayName(userId) {
  const users = Array.isArray(state.users) ? state.users : [];
  const u = users.find(x => x.id === userId);
  return u && u.name ? u.name : userId;
}

function closeMembersModal() {
  const existing = document.getElementById("memberModal");
  if (existing) existing.remove();
}

function openMembersModal(projectId) {
  closeMembersModal();

  const project = state.projects.find(p => p.id === projectId);
  if (!project) return;
  const currentUser = getCurrentUser();
  if (!canEditProject(currentUser, project)) return;

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.id = "memberModal";

  const modal = document.createElement("div");
  modal.className = "modal";
  overlay.appendChild(modal);

  modal.innerHTML = `
    <h3></h3>
    <div class="members-list"></div>
    <div class="modal-form">
      <select class="new-member-user"></select>
      <select class="new-member-role">
        <option value="admin">Admin</option>
        <option value="editor" selected>Editor</option>
        <option value="viewer">Viewer</option>
      </select>
      <button class="btn btn-primary add-member-btn" type="button">Anadir</button>
    </div>
    <div class="modal-actions">
      <button class="btn close-btn" type="button">Cerrar</button>
    </div>
  `;
  modal.querySelector("h3").textContent = `Miembros de "${project.name}"`;

  const list = modal.querySelector(".members-list");
  const members = Array.isArray(project.members) ? project.members : [];
  const users = Array.isArray(state.users) ? state.users : [];
  const noUsers = users.length === 0;

  if (members.length === 0) {
    const empty = document.createElement("div");
    empty.className = "muted";
    empty.textContent = noUsers
      ? "Aun no hay usuarios registrados."
      : "Este proyecto aun no tiene miembros.";
    list.appendChild(empty);
  } else {
    members.forEach(m => {
      const row = document.createElement("div");
      row.className = "member-row";
      row.innerHTML = `
        <span class="m-name"></span>
        <select class="m-role">
          <option value="admin">Admin</option>
          <option value="editor">Editor</option>
          <option value="viewer">Viewer</option>
        </select>
        <button class="icon-btn danger m-remove" type="button" title="Quitar">X</button>
      `;
      row.querySelector(".m-name").textContent = userDisplayName(m.userId);
      const roleSel = row.querySelector(".m-role");
      roleSel.value = ROLES.includes(m.role) ? m.role : "viewer";
      roleSel.addEventListener("change", () => {
        updateProjectMemberRole(projectId, m.userId, roleSel.value);
      });
      row.querySelector(".m-remove").addEventListener("click", () => {
        removeProjectMember(projectId, m.userId);
        openMembersModal(projectId);
      });
      list.appendChild(row);
    });
  }

  const userSel = modal.querySelector(".new-member-user");
  const roleSel = modal.querySelector(".new-member-role");
  const addBtn = modal.querySelector(".add-member-btn");

  const memberIds = new Set(members.map(m => m.userId));
  const candidates = users.filter(u => !memberIds.has(u.id));

  if (noUsers) {
    const opt = document.createElement("option");
    opt.textContent = "Sin usuarios registrados";
    userSel.appendChild(opt);
    userSel.disabled = true;
    roleSel.disabled = true;
    addBtn.disabled = true;
  } else if (candidates.length === 0) {
    const opt = document.createElement("option");
    opt.textContent = "No quedan usuarios por anadir";
    userSel.appendChild(opt);
    userSel.disabled = true;
    roleSel.disabled = true;
    addBtn.disabled = true;
  } else {
    candidates.forEach(u => {
      const opt = document.createElement("option");
      opt.value = u.id;
      opt.textContent = u.name || u.id;
      userSel.appendChild(opt);
    });
    addBtn.addEventListener("click", () => {
      const userId = userSel.value;
      const role = roleSel.value;
      if (!userId || !ROLES.includes(role)) return;
      if (addProjectMember(projectId, userId, role)) {
        openMembersModal(projectId);
      }
    });
  }

  modal.querySelector(".close-btn").addEventListener("click", () => {
    closeMembersModal();
    render();
  });
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) {
      closeMembersModal();
      render();
    }
  });

  document.body.appendChild(overlay);
}
