// Punto de entrada. Garantiza el esquema v2 en localStorage, cablea los
// listeners del DOM declarado en index.html, llama a servicios y re-pinta
// via render(). No toca localStorage directamente.

import "./style.css";
import { ensureSchema } from "./infra/local-storage.js";
import { render, toggleUserMenu, closeUserMenu, closeAdminModal, closeMembersModal, closeAssigneePopover } from "./ui/render.js";
import * as projectsService from "./services/projects.service.js";
import * as tasksService from "./services/tasks.service.js";
import * as settingsService from "./services/settings.service.js";
import { ICON_KEYS, DEFAULT_ICON_KEY, renderIcon } from "./icons.catalog.js";
import { getRoute, onRouteChange } from "./ui/router.js";
import { renderTaskDetail } from "./ui/task-detail.view.js";

ensureSchema();

const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitle");
const taskDeadlineInput = document.getElementById("taskDeadline");
const taskPriorityInput = document.getElementById("taskPriority");
const taskAssigneeInput = document.getElementById("taskAssignee");
const taskNotesInput = document.getElementById("taskNotes");
const filtersEl = document.getElementById("filters");
const clearDoneBtn = document.getElementById("clearDoneBtn");

// Dialogo de nuevo proyecto
const openProjectDialogBtn = document.getElementById("openProjectDialogBtn");
const projectDialog = document.getElementById("projectDialog");
const projectDialogForm = document.getElementById("projectDialogForm");
const dlgProjectName = document.getElementById("dlgProjectName");
const dlgProjectColor = document.getElementById("dlgProjectColor");
const dlgIconGrid = document.getElementById("dlgIconGrid");
const dlgCancelBtn = document.getElementById("dlgCancelBtn");

let selectedIconKey = DEFAULT_ICON_KEY;

function buildIconGrid() {
  dlgIconGrid.innerHTML = "";
  ICON_KEYS.forEach(key => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "icon-choice" + (key === selectedIconKey ? " selected" : "");
    btn.dataset.iconKey = key;
    btn.title = key;
    btn.innerHTML = renderIcon(key);
    btn.addEventListener("click", () => {
      selectedIconKey = key;
      dlgIconGrid.querySelectorAll(".icon-choice").forEach(b => {
        b.classList.toggle("selected", b.dataset.iconKey === selectedIconKey);
      });
    });
    dlgIconGrid.appendChild(btn);
  });
}

function openProjectDialog() {
  selectedIconKey = DEFAULT_ICON_KEY;
  dlgProjectName.value = "";
  dlgProjectColor.value = "#4f46e5";
  buildIconGrid();
  if (typeof projectDialog.showModal === "function") {
    projectDialog.showModal();
  } else {
    projectDialog.setAttribute("open", "");
  }
  setTimeout(() => dlgProjectName.focus(), 0);
}

function closeProjectDialog() {
  if (projectDialog.open) projectDialog.close();
  else projectDialog.removeAttribute("open");
}

openProjectDialogBtn.addEventListener("click", openProjectDialog);

dlgCancelBtn.addEventListener("click", (e) => {
  e.preventDefault();
  closeProjectDialog();
});

projectDialogForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const created = await projectsService.addProject({
    name: dlgProjectName.value,
    color: dlgProjectColor.value,
    iconKey: selectedIconKey,
  });
  if (!created) {
    dlgProjectName.focus();
    return;
  }
  closeProjectDialog();
  await render();
});

projectDialog.addEventListener("click", (e) => {
  if (e.target === projectDialog) closeProjectDialog();
});

taskTitleInput.addEventListener("focus", () => taskForm.classList.add("expanded"));

taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const task = await tasksService.addTask({
    title: taskTitleInput.value,
    notes: taskNotesInput.value,
    deadline: taskDeadlineInput.value,
    priority: taskPriorityInput.value,
    assigneeId: taskAssigneeInput.value || null,
  });
  if (!task) return;
  taskForm.reset();
  taskPriorityInput.value = "med";
  taskAssigneeInput.value = "";
  taskForm.classList.remove("expanded");
  await render();
});

filtersEl.addEventListener("click", async (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  await settingsService.setFilter(btn.dataset.filter);
  await render();
});

clearDoneBtn.addEventListener("click", async () => {
  const n = await tasksService.clearDoneTasks();
  if (n > 0) await render();
});

// --- Gestion de usuarios ---
const userSwitcherBtn = document.getElementById("userSwitcherBtn");
const userSwitcherEl = document.getElementById("userSwitcher");
const adminMembersRoot = document.getElementById("adminMembersRoot");
const adminCloseBtn = document.getElementById("adminCloseBtn");

userSwitcherBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  toggleUserMenu();
});

document.addEventListener("click", (e) => {
  if (!userSwitcherEl.contains(e.target)) closeUserMenu();
  if (e.target.closest(".assignee-popover")) return;
  if (e.target.closest(".assignee-avatar")) return;
  if (e.target.closest(".assignee-chip")) return;
  closeAssigneePopover();
});

adminCloseBtn.addEventListener("click", () => {
  closeAdminModal();
});

adminMembersRoot.addEventListener("click", (e) => {
  if (e.target === adminMembersRoot) closeAdminModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  closeUserMenu();
  closeAdminModal();
  closeMembersModal();
});

// --- Router ---
const mainEl = document.querySelector("main");
const taskDetailRoot = document.getElementById("taskDetailRoot");

async function applyRoute(route) {
  if (route.name === "taskDetail") {
    mainEl.hidden = true;
    taskDetailRoot.hidden = false;
    await renderTaskDetail(taskDetailRoot, route.params.id);
  } else {
    taskDetailRoot.hidden = true;
    taskDetailRoot.innerHTML = "";
    mainEl.hidden = false;
    await render();
  }
}

onRouteChange(applyRoute);

(async () => {
  await applyRoute(getRoute());
})();
