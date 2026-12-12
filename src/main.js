import "./style.css";
import { render } from "./render.js";
import {
  addProject,
  addTask,
  clearDoneTasks,
  setFilter,
} from "./state.js";
import { ICON_KEYS, DEFAULT_ICON_KEY, renderIcon } from "./icons.catalog.js";

const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitle");
const taskDeadlineInput = document.getElementById("taskDeadline");
const taskPriorityInput = document.getElementById("taskPriority");
const taskNotesInput = document.getElementById("taskNotes");
const filtersEl = document.getElementById("filters");
const clearDoneBtn = document.getElementById("clearDoneBtn");

// Dialogo de proyecto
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

projectDialogForm.addEventListener("submit", (e) => {
  // method=dialog cerrara el dialogo con el valor del boton; evitamos cerrar si no se crea
  e.preventDefault();
  const ok = addProject(dlgProjectName.value, dlgProjectColor.value, selectedIconKey);
  if (!ok) {
    dlgProjectName.focus();
    return;
  }
  closeProjectDialog();
  render();
});

// Cerrar dialogo al pulsar en el backdrop
projectDialog.addEventListener("click", (e) => {
  if (e.target === projectDialog) closeProjectDialog();
});

taskTitleInput.addEventListener("focus", () => taskForm.classList.add("expanded"));

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const ok = addTask({
    title: taskTitleInput.value,
    notes: taskNotesInput.value,
    deadline: taskDeadlineInput.value,
    priority: taskPriorityInput.value,
  });
  if (!ok) return;
  taskForm.reset();
  taskPriorityInput.value = "med";
  taskForm.classList.remove("expanded");
  render();
});

filtersEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  setFilter(btn.dataset.filter);
  render();
});

clearDoneBtn.addEventListener("click", () => {
  const n = clearDoneTasks();
  if (n > 0) render();
});

render();
