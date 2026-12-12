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
import {
  currentUser,
  isCurrentOwner,
  switchUser,
  addUser,
  removeUser,
  logoutUser,
  createAvatar,
} from "./identity.js";
import { daysUntil, formatDeadline, priorityLabel, SOON_DAYS } from "./utils.js";

const projectListEl = document.getElementById("projectList");
const taskListEl = document.getElementById("taskList");
const titleTextEl = document.getElementById("titleText");
const titleColorEl = document.getElementById("titleColor");

const profilePickerRoot = document.getElementById("profilePickerRoot");
const profileTilesEl = document.getElementById("profileTiles");

const userSwitcherEl = document.getElementById("userSwitcher");
const userSwitcherBtn = document.getElementById("userSwitcherBtn");
const userSwitcherAvatar = document.getElementById("userSwitcherAvatar");
const userSwitcherNameEl = document.getElementById("userSwitcherName");
const userSwitcherMenu = document.getElementById("userSwitcherMenu");

const adminMembersRoot = document.getElementById("adminMembersRoot");
const adminMembersBody = document.getElementById("adminMembersBody");

// UI state puramente visual (no se persiste).
const ui = {
  menuOpen: false,
  adminOpen: false,
};

export function render() {
  const user = currentUser();
  const pickerActive = !user;

  document.body.classList.toggle("picker-active", pickerActive);
  profilePickerRoot.classList.toggle("active", pickerActive);
  profilePickerRoot.setAttribute("aria-hidden", pickerActive ? "false" : "true");

  if (pickerActive) {
    ui.menuOpen = false;
    ui.adminOpen = false;
    closeAdminModal();
    closeUserMenu();
    renderProfilePicker();
    return;
  }

  renderUserSwitcher(user);
  renderProjects();
  renderHeader();
  renderTasks();
  renderAdminModal(user);
}

// ---------- Profile picker ----------

function renderProfilePicker() {
  profileTilesEl.innerHTML = "";

  state.users.forEach(u => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "profile-tile";
    tile.appendChild(createAvatar(u, 80));

    const nameEl = document.createElement("div");
    nameEl.className = "profile-tile-name";
    nameEl.textContent = u.name;
    tile.appendChild(nameEl);

    const roleEl = document.createElement("div");
    roleEl.className = "profile-tile-role";
    roleEl.textContent = u.globalRole === "owner" ? "Owner" : "Miembro";
    tile.appendChild(roleEl);

    tile.addEventListener("click", () => {
      const res = switchUser(u.id);
      if (res.ok) render();
    });
    profileTilesEl.appendChild(tile);
  });

  const addTile = document.createElement("button");
  addTile.type = "button";
  addTile.className = "profile-tile add";
  const addAvatar = document.createElement("span");
  addAvatar.className = "avatar add-avatar";
  addAvatar.style.width = "80px";
  addAvatar.style.height = "80px";
  addAvatar.style.fontSize = "36px";
  addAvatar.textContent = "+";
  addTile.appendChild(addAvatar);

  const addLabel = document.createElement("div");
  addLabel.className = "profile-tile-name";
  addLabel.textContent = "Anadir miembro";
  addTile.appendChild(addLabel);

  addTile.addEventListener("click", () => {
    const name = prompt("Nombre del nuevo miembro:");
    if (name === null) return;
    const res = addUser({ name });
    if (!res.ok) {
      if (res.reason === "name") alert("El nombre no puede estar vacio.");
      return;
    }
    switchUser(res.user.id);
    render();
  });
  profileTilesEl.appendChild(addTile);
}

// ---------- Sidebar user switcher ----------

function renderUserSwitcher(user) {
  // Avatar/nombre del usuario activo.
  userSwitcherAvatar.replaceChildren();
  const avatar = createAvatar(user, 28);
  // Sustituir el span placeholder por el avatar generado (mantener id/clase).
  userSwitcherAvatar.style.background = avatar.style.background;
  userSwitcherAvatar.style.color = "#fff";
  userSwitcherAvatar.style.width = "28px";
  userSwitcherAvatar.style.height = "28px";
  userSwitcherAvatar.style.fontSize = "12px";
  userSwitcherAvatar.textContent = avatar.textContent;

  userSwitcherNameEl.textContent = user.name;
  userSwitcherBtn.setAttribute("aria-expanded", ui.menuOpen ? "true" : "false");

  renderUserMenu(user);
  userSwitcherMenu.hidden = !ui.menuOpen;
}

function renderUserMenu(user) {
  userSwitcherMenu.innerHTML = "";

  const others = state.users.filter(u => u.id !== user.id);
  others.forEach(u => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "user-menu-item";
    item.appendChild(createAvatar(u, 24));
    const label = document.createElement("span");
    label.className = "user-menu-label";
    label.textContent = u.name;
    item.appendChild(label);
    item.addEventListener("click", () => {
      const res = switchUser(u.id);
      if (res.ok) {
        ui.menuOpen = false;
        render();
      }
    });
    userSwitcherMenu.appendChild(item);
  });

  if (others.length > 0) {
    const sep = document.createElement("div");
    sep.className = "user-menu-sep";
    userSwitcherMenu.appendChild(sep);
  }

  const adminBtn = document.createElement("button");
  adminBtn.type = "button";
  adminBtn.className = "user-menu-item";
  adminBtn.textContent = "Administrar miembros";
  adminBtn.addEventListener("click", () => {
    ui.menuOpen = false;
    ui.adminOpen = true;
    render();
  });
  userSwitcherMenu.appendChild(adminBtn);

  const logoutBtn = document.createElement("button");
  logoutBtn.type = "button";
  logoutBtn.className = "user-menu-item";
  logoutBtn.textContent = "Cerrar sesion";
  logoutBtn.addEventListener("click", () => {
    ui.menuOpen = false;
    logoutUser();
    render();
  });
  userSwitcherMenu.appendChild(logoutBtn);
}

export function toggleUserMenu() {
  ui.menuOpen = !ui.menuOpen;
  render();
}

export function closeUserMenu() {
  if (!ui.menuOpen) return;
  ui.menuOpen = false;
  userSwitcherMenu.hidden = true;
  userSwitcherBtn.setAttribute("aria-expanded", "false");
}

// ---------- Admin members modal ----------

export function openAdminModal() {
  ui.adminOpen = true;
  render();
}

export function closeAdminModal() {
  if (!ui.adminOpen && adminMembersRoot.hidden) return;
  ui.adminOpen = false;
  adminMembersRoot.hidden = true;
}

function renderAdminModal(user) {
  adminMembersRoot.hidden = !ui.adminOpen;
  if (!ui.adminOpen) return;
  adminMembersBody.innerHTML = "";

  if (!isCurrentOwner()) {
    const msg = document.createElement("div");
    msg.className = "admin-denied";
    msg.textContent = "Solo el owner puede administrar miembros.";
    adminMembersBody.appendChild(msg);
    return;
  }

  state.users.forEach(u => {
    const row = document.createElement("div");
    row.className = "member-row";
    row.appendChild(createAvatar(u, 36));

    const info = document.createElement("div");
    info.className = "member-info";
    const nameEl = document.createElement("div");
    nameEl.className = "member-name";
    nameEl.textContent = u.name + (u.id === user.id ? " (tu)" : "");
    info.appendChild(nameEl);
    if (u.email) {
      const emailEl = document.createElement("div");
      emailEl.className = "member-email";
      emailEl.textContent = u.email;
      info.appendChild(emailEl);
    }
    const roleEl = document.createElement("div");
    roleEl.className = "member-role";
    roleEl.textContent = u.globalRole === "owner" ? "Owner" : "Miembro";
    info.appendChild(roleEl);
    row.appendChild(info);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "icon-btn danger";
    del.title = "Borrar miembro";
    del.textContent = "X";
    del.addEventListener("click", () => {
      if (!confirm("Borrar al miembro " + u.name + "?")) return;
      const res = removeUser(u.id);
      if (!res.ok) {
        if (res.reason === "current") alert("No puedes borrar al usuario activo.");
        else if (res.reason === "last-owner") alert("No puedes borrar al unico owner.");
        else alert("No se pudo borrar al miembro.");
        return;
      }
      render();
    });
    row.appendChild(del);

    adminMembersBody.appendChild(row);
  });

  const addRow = document.createElement("div");
  addRow.className = "admin-add-row";
  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "btn btn-primary";
  addBtn.textContent = "Anadir miembro";
  addBtn.addEventListener("click", () => {
    const name = prompt("Nombre del nuevo miembro:");
    if (name === null) return;
    const res = addUser({ name });
    if (!res.ok) {
      if (res.reason === "name") alert("El nombre no puede estar vacio.");
      return;
    }
    render();
  });
  addRow.appendChild(addBtn);
  adminMembersBody.appendChild(addRow);
}

// ---------- Projects/header/tasks (sin cambios de logica) ----------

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
