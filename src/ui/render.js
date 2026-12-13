// Capa de UI. Lee datos via services (firmas async) y manipula el DOM sin
// usar innerHTML con interpolacion de datos de usuario (siempre textContent).
// No conoce localStorage ni los repositorios.

import * as projectsService from "../services/projects.service.js";
import * as tasksService from "../services/tasks.service.js";
import * as settingsService from "../services/settings.service.js";
import * as identityService from "../services/identity.service.js";
import * as assignmentService from "../services/assignment.service.js";
import * as authz from "../services/authz.service.js";
import { daysUntil, formatDeadline, priorityLabel } from "../utils.js";
import { SOON_DAYS, DEFAULT_SELECTED_PROJECT, INBOX_PROJECT_ID, PROJECT_ROLES } from "../domain/constants.js";
import { renderIcon } from "../icons.catalog.js";
import { createAvatar, initialsOf } from "./user-avatar.js";
import { navigate } from "./router.js";

const projectListEl = document.getElementById("projectList");
const taskListEl = document.getElementById("taskList");
const taskAssigneeInput = document.getElementById("taskAssignee");
const titleTextEl = document.getElementById("titleText");
const titleColorEl = document.getElementById("titleColor");

const profilePickerRoot = document.getElementById("profilePickerRoot");
const profileTilesEl = document.getElementById("profileTiles");

const userSwitcherEl = document.getElementById("userSwitcher");
const userSwitcherAvatar = document.getElementById("userSwitcherAvatar");
const userSwitcherNameEl = document.getElementById("userSwitcherName");
const userSwitcherMenu = document.getElementById("userSwitcherMenu");

const adminMembersRoot = document.getElementById("adminMembersRoot");
const adminMembersBody = document.getElementById("adminMembersBody");

const UNKNOWN_PROJECT = { id: "", name: "-", color: "#888" };

// UI state puramente visual (no se persiste).
const ui = {
  menuOpen: false,
  adminOpen: false,
  membersModalProjectId: null,
  openAssigneePopoverTaskId: null,
};

export function openMembersModal(projectId) {
  ui.membersModalProjectId = projectId;
  render();
}

export function closeMembersModal() {
  if (ui.membersModalProjectId === null) return false;
  ui.membersModalProjectId = null;
  render();
  return true;
}

export function closeAssigneePopover() {
  if (ui.openAssigneePopoverTaskId === null) return false;
  ui.openAssigneePopoverTaskId = null;
  render();
  return true;
}

export function toggleUserMenu() {
  ui.menuOpen = !ui.menuOpen;
  render();
}

export function closeUserMenu() {
  if (!ui.menuOpen) return false;
  ui.menuOpen = false;
  render();
  return true;
}

export function closeAdminModal() {
  if (!ui.adminOpen) return false;
  ui.adminOpen = false;
  render();
  return true;
}

/**
 * Re-pinta sidebar, cabecera y lista de tareas. Si no hay usuario activo,
 * muestra el selector de perfil a pantalla completa en lugar de la UI.
 */
export async function render() {
  const user = await identityService.currentUser();
  const pickerActive = !user;

  document.body.classList.toggle("picker-active", pickerActive);
  profilePickerRoot.classList.toggle("active", pickerActive);
  profilePickerRoot.setAttribute("aria-hidden", pickerActive ? "false" : "true");

  if (pickerActive) {
    ui.menuOpen = false;
    ui.adminOpen = false;
    await renderProfilePicker();
    return;
  }

  const [projects, tasks, settings, users] = await Promise.all([
    projectsService.listProjects(),
    tasksService.listTasks(),
    settingsService.getSettings(),
    identityService.listUsers(),
  ]);
  const visible = authz.visibleProjects(user, projects);
  await renderUserSwitcher(user);
  renderProjects(visible, tasks, settings, user);
  renderHeader(projects, settings);
  await renderAssigneeSelect(settings);
  await renderTasks(projects, users, user);
  await renderAdminModal(user);
  await renderMembersModal(user, projects);
}

async function renderAssigneeSelect(settings) {
  if (!taskAssigneeInput) return;
  const previous = taskAssigneeInput.value;
  taskAssigneeInput.innerHTML = "";
  const none = document.createElement("option");
  none.value = "";
  none.textContent = "Sin asignar";
  taskAssigneeInput.appendChild(none);

  const targetProjectId = settings.selectedProjectId === DEFAULT_SELECTED_PROJECT
    ? INBOX_PROJECT_ID
    : settings.selectedProjectId;
  const candidates = await assignmentService.listAssigneesForProject(targetProjectId);
  candidates.forEach(u => {
    const opt = document.createElement("option");
    opt.value = u.id;
    opt.textContent = u.name;
    taskAssigneeInput.appendChild(opt);
  });
  if (previous && candidates.some(u => u.id === previous)) {
    taskAssigneeInput.value = previous;
  } else {
    taskAssigneeInput.value = "";
  }
}

async function renderProfilePicker() {
  profileTilesEl.innerHTML = "";
  const users = await identityService.listUsers();

  users.forEach(u => {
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

    tile.addEventListener("click", async () => {
      const res = await identityService.switchUser(u.id);
      if (res.ok) await render();
    });
    profileTilesEl.appendChild(tile);
  });

  const addTile = document.createElement("button");
  addTile.type = "button";
  addTile.className = "profile-tile profile-tile-add";
  const plus = document.createElement("span");
  plus.className = "profile-tile-plus";
  plus.textContent = "+";
  addTile.appendChild(plus);
  const label = document.createElement("div");
  label.className = "profile-tile-name";
  label.textContent = "Anadir miembro";
  addTile.appendChild(label);
  addTile.addEventListener("click", async () => {
    const name = prompt("Nombre del miembro:");
    if (!name) return;
    const res = await identityService.addUser({ name });
    if (res.ok) {
      await identityService.switchUser(res.user.id);
      await render();
    }
  });
  profileTilesEl.appendChild(addTile);
}

async function renderUserSwitcher(user) {
  userSwitcherAvatar.replaceChildren();
  userSwitcherAvatar.style.background = user.avatarColor || "#9ca3af";
  userSwitcherAvatar.style.width = "28px";
  userSwitcherAvatar.style.height = "28px";
  userSwitcherAvatar.style.fontSize = "12px";
  userSwitcherAvatar.textContent = initialsOf(user.name);
  userSwitcherNameEl.textContent = user.name;

  userSwitcherEl.querySelector(".user-switcher-btn").setAttribute("aria-expanded", ui.menuOpen ? "true" : "false");
  userSwitcherMenu.hidden = !ui.menuOpen;

  if (!ui.menuOpen) return;

  userSwitcherMenu.innerHTML = "";
  const others = (await identityService.listUsers()).filter(u => u.id !== user.id);

  if (others.length === 0) {
    const empty = document.createElement("div");
    empty.className = "user-switcher-empty";
    empty.textContent = "Solo estas tu";
    userSwitcherMenu.appendChild(empty);
  } else {
    others.forEach(u => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "user-switcher-item";
      item.appendChild(createAvatar(u, 24));
      const n = document.createElement("span");
      n.textContent = u.name;
      item.appendChild(n);
      item.addEventListener("click", async () => {
        const res = await identityService.switchUser(u.id);
        if (res.ok) {
          ui.menuOpen = false;
          await render();
        }
      });
      userSwitcherMenu.appendChild(item);
    });
  }

  const sep = document.createElement("div");
  sep.className = "user-switcher-sep";
  userSwitcherMenu.appendChild(sep);

  const adminLink = document.createElement("button");
  adminLink.type = "button";
  adminLink.className = "user-switcher-item user-switcher-link";
  adminLink.textContent = "Administrar miembros";
  adminLink.addEventListener("click", () => {
    ui.menuOpen = false;
    ui.adminOpen = true;
    render();
  });
  userSwitcherMenu.appendChild(adminLink);

  const logout = document.createElement("button");
  logout.type = "button";
  logout.className = "user-switcher-item user-switcher-link";
  logout.textContent = "Cerrar sesion";
  logout.addEventListener("click", async () => {
    await identityService.logoutUser();
    ui.menuOpen = false;
    await render();
  });
  userSwitcherMenu.appendChild(logout);
}

async function renderAdminModal(user) {
  adminMembersRoot.hidden = !ui.adminOpen;
  if (!ui.adminOpen) return;

  adminMembersBody.innerHTML = "";

  if (user.globalRole !== "owner") {
    const warn = document.createElement("p");
    warn.textContent = "Solo el owner puede administrar miembros.";
    adminMembersBody.appendChild(warn);
    return;
  }

  const users = await identityService.listUsers();
  const list = document.createElement("div");
  list.className = "members-list";

  users.forEach(u => {
    const row = document.createElement("div");
    row.className = "member-row";
    row.appendChild(createAvatar(u, 32));

    const name = document.createElement("div");
    name.className = "member-name";
    name.textContent = u.name;
    row.appendChild(name);

    const role = document.createElement("span");
    role.className = "member-role";
    role.textContent = u.globalRole === "owner" ? "Owner" : "Miembro";
    row.appendChild(role);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn btn-icon";
    del.textContent = "X";
    del.title = "Borrar";
    del.addEventListener("click", async () => {
      const res = await identityService.removeUser(u.id);
      if (!res.ok) {
        if (res.reason === "current") alert("No puedes borrar al usuario activo.");
        else if (res.reason === "last-owner") alert("No puedes borrar al unico owner.");
        return;
      }
      await render();
    });
    row.appendChild(del);

    list.appendChild(row);
  });
  adminMembersBody.appendChild(list);

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "btn btn-primary";
  addBtn.textContent = "+ Anadir miembro";
  addBtn.addEventListener("click", async () => {
    const name = prompt("Nombre del nuevo miembro:");
    if (!name) return;
    const res = await identityService.addUser({ name });
    if (res.ok) await render();
  });
  adminMembersBody.appendChild(addBtn);
}

function projectById(projects, id) {
  return projects.find(p => p.id === id) || UNKNOWN_PROJECT;
}

function renderProjects(projects, tasks, settings, currentUser) {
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
      const canManageMembers = authz.canEditProject(currentUser, p);
      const options = canManageMembers
        ? `"r" renombrar, "d" borrar, "m" miembros`
        : `"r" renombrar, "d" borrar`;
      const action = prompt(`Proyecto "${p.name}"\n\nEscribe: ${options}`, "r");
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
      } else if (action === "m" && canManageMembers) {
        openMembersModal(p.id);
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

async function renderTasks(projects, users, currentUser) {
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

  const userById = (id) => (id ? users.find(u => u.id === id) || null : null);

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
    main.style.cursor = "pointer";
    main.title = "Abrir detalle";
    main.addEventListener("click", () => {
      navigate("#/task/" + encodeURIComponent(t.id));
    });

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

    const assigneeSlot = document.createElement("span");
    assigneeSlot.className = "assignee-slot";
    renderAssigneeInCard(assigneeSlot, t, project, users, userById, currentUser);
    meta.appendChild(assigneeSlot);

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

async function renderMembersModal(currentUser, projects) {
  let host = document.getElementById("membersModalRoot");
  if (!host) {
    host = document.createElement("div");
    host.id = "membersModalRoot";
    host.className = "modal-root";
    host.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="membersModalTitle">
        <header>
          <h3 id="membersModalTitle">Miembros del proyecto</h3>
          <button type="button" class="icon-btn" id="membersCloseBtn" title="Cerrar">X</button>
        </header>
        <div class="modal-body" id="membersModalBody"></div>
      </div>`;
    document.body.appendChild(host);
    host.addEventListener("click", (e) => {
      if (e.target === host) closeMembersModal();
    });
    host.querySelector("#membersCloseBtn").addEventListener("click", closeMembersModal);
  }

  const projectId = ui.membersModalProjectId;
  host.hidden = projectId === null;
  if (projectId === null) return;

  const project = projects.find(p => p.id === projectId);
  const body = host.querySelector("#membersModalBody");
  body.innerHTML = "";

  if (!project || !authz.canEditProject(currentUser, project)) {
    const warn = document.createElement("p");
    warn.textContent = "No tienes permisos para gestionar los miembros de este proyecto.";
    body.appendChild(warn);
    return;
  }

  host.querySelector("#membersModalTitle").textContent = `Miembros: ${project.name}`;

  const users = await identityService.listUsers();
  const members = Array.isArray(project.members) ? project.members : [];

  if (users.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "Aun no hay usuarios registrados.";
    body.appendChild(empty);
    return;
  }

  const list = document.createElement("div");
  list.className = "members-list";
  if (members.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No hay miembros asignados a este proyecto.";
    body.appendChild(empty);
  } else {
    members.forEach(m => {
      const u = users.find(x => x.id === m.userId);
      const row = document.createElement("div");
      row.className = "member-row";
      row.appendChild(createAvatar(u || null, 32));

      const name = document.createElement("div");
      name.className = "member-name";
      name.textContent = u ? u.name : "(usuario borrado)";
      row.appendChild(name);

      const roleSelect = document.createElement("select");
      PROJECT_ROLES.forEach(r => {
        const opt = document.createElement("option");
        opt.value = r;
        opt.textContent = r;
        if (r === m.role) opt.selected = true;
        roleSelect.appendChild(opt);
      });
      roleSelect.addEventListener("change", async () => {
        await projectsService.updateProjectMemberRole(project.id, m.userId, roleSelect.value);
        await render();
      });
      row.appendChild(roleSelect);

      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn btn-icon";
      del.textContent = "X";
      del.title = "Quitar miembro";
      del.addEventListener("click", async () => {
        await projectsService.removeProjectMember(project.id, m.userId);
        await render();
      });
      row.appendChild(del);

      list.appendChild(row);
    });
    body.appendChild(list);
  }

  // Formulario para anadir
  const nonMembers = users.filter(u => !members.some(m => m.userId === u.id));
  if (nonMembers.length > 0) {
    const form = document.createElement("div");
    form.className = "modal-form";

    const userSel = document.createElement("select");
    nonMembers.forEach(u => {
      const o = document.createElement("option");
      o.value = u.id;
      o.textContent = u.name;
      userSel.appendChild(o);
    });

    const roleSel = document.createElement("select");
    PROJECT_ROLES.forEach(r => {
      const o = document.createElement("option");
      o.value = r;
      o.textContent = r;
      roleSel.appendChild(o);
    });
    roleSel.value = "editor";

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-primary";
    addBtn.textContent = "Anadir";
    addBtn.addEventListener("click", async () => {
      await projectsService.addProjectMember(project.id, userSel.value, roleSel.value);
      await render();
    });

    form.append(userSel, roleSel, addBtn);
    body.appendChild(form);
  } else {
    const empty = document.createElement("p");
    empty.className = "members-empty-add";
    empty.textContent = "Todos los usuarios ya son miembros.";
    body.appendChild(empty);
  }
}

function renderAssigneeInCard(slot, task, project, users, userById, currentUser) {
  const wrap = document.createElement("span");
  wrap.className = "assignee-wrap";
  wrap.addEventListener("click", (e) => e.stopPropagation());

  const assigned = userById(task.assigneeId);
  const canAssign = authz.canAssignTask(currentUser, task, project);

  if (assigned) {
    const avatar = document.createElement("button");
    avatar.type = "button";
    avatar.className = "assignee-avatar";
    avatar.style.background = assigned.avatarColor || "#4f46e5";
    avatar.title = "Asignado a " + assigned.name;
    avatar.textContent = initialsOf(assigned.name);
    avatar.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (!canAssign) return;
      toggleAssigneePopover(task.id);
    });
    wrap.appendChild(avatar);
  } else {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "assignee-chip tag";
    chip.textContent = "Sin asignar";
    chip.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (!canAssign) return;
      toggleAssigneePopover(task.id);
    });
    wrap.appendChild(chip);

    if (canAssign && currentUser) {
      const selfBtn = document.createElement("button");
      selfBtn.type = "button";
      selfBtn.className = "assignee-chip tag self-assign";
      selfBtn.textContent = "Asignarmela a mi";
      selfBtn.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        const res = await assignmentService.selfAssign(task.id);
        if (res.ok) {
          ui.openAssigneePopoverTaskId = null;
          await render();
        }
      });
      wrap.appendChild(selfBtn);
    }
  }

  if (ui.openAssigneePopoverTaskId === task.id && canAssign) {
    wrap.appendChild(buildAssigneePopover(task, project, users, currentUser));
  }

  slot.appendChild(wrap);
}

function buildAssigneePopover(task, project, users, currentUser) {
  const pop = document.createElement("div");
  pop.className = "assignee-popover";
  pop.addEventListener("click", (e) => e.stopPropagation());

  const unassignBtn = document.createElement("button");
  unassignBtn.type = "button";
  unassignBtn.className = "assignee-popover-item" + (!task.assigneeId ? " active" : "");
  unassignBtn.textContent = "Sin asignar";
  unassignBtn.addEventListener("click", async () => {
    const res = await assignmentService.assignTask(task.id, null);
    ui.openAssigneePopoverTaskId = null;
    if (res.ok) await render();
    else await render();
  });
  pop.appendChild(unassignBtn);

  // Mostrar unicamente los miembros del proyecto como candidatos.
  const legacy = project && project.ownerId == null && (!project.members || project.members.length === 0);
  const allowedIds = new Set();
  if (project && project.ownerId) allowedIds.add(project.ownerId);
  if (project && Array.isArray(project.members)) project.members.forEach(m => allowedIds.add(m.userId));
  const candidates = legacy ? users : users.filter(u => allowedIds.has(u.id));

  candidates.forEach(u => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "assignee-popover-item" + (task.assigneeId === u.id ? " active" : "");

    const dot = document.createElement("span");
    dot.className = "assignee-popover-dot";
    dot.style.background = u.avatarColor || "#4f46e5";
    dot.textContent = initialsOf(u.name);
    item.appendChild(dot);

    const label = document.createElement("span");
    label.className = "assignee-popover-name";
    label.textContent = u.name + (currentUser && u.id === currentUser.id ? " (yo)" : "");
    item.appendChild(label);

    item.addEventListener("click", async () => {
      const res = await assignmentService.assignTask(task.id, u.id);
      ui.openAssigneePopoverTaskId = null;
      if (res.ok) await render();
      else await render();
    });
    pop.appendChild(item);
  });

  return pop;
}

function toggleAssigneePopover(taskId) {
  ui.openAssigneePopoverTaskId = ui.openAssigneePopoverTaskId === taskId ? null : taskId;
  render();
}
