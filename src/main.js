import "./style.css";
import { render } from "./render.js";
import {
  addProject,
  addTask,
  clearDoneTasks,
  getTaskById,
  setFilter,
} from "./state.js";
import { getRoute, onRouteChange, navigate } from "./router.js";
import { renderTaskDetail } from "./task-detail.view.js";

// Guardamos el HTML original de <main> para poder restaurarlo
// al volver al home desde la vista de detalle.
const mainEl = document.querySelector("main");
const HOME_HTML = mainEl.innerHTML;

function bindHomeListeners() {
  const taskForm = document.getElementById("taskForm");
  const taskTitleInput = document.getElementById("taskTitle");
  const taskDeadlineInput = document.getElementById("taskDeadline");
  const taskPriorityInput = document.getElementById("taskPriority");
  const taskNotesInput = document.getElementById("taskNotes");
  const filtersEl = document.getElementById("filters");
  const clearDoneBtn = document.getElementById("clearDoneBtn");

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
}

// Listeners del sidebar: existen fuera de <main> y solo se
// cablean una vez al cargar la app.
function bindSidebarListeners() {
  const addProjectBtn = document.getElementById("addProjectBtn");
  const newProjectName = document.getElementById("newProjectName");
  const newProjectColor = document.getElementById("newProjectColor");

  addProjectBtn.addEventListener("click", () => {
    if (addProject(newProjectName.value, newProjectColor.value)) {
      newProjectName.value = "";
      render();
    }
  });
  newProjectName.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addProjectBtn.click();
    }
  });
}

function mountHome() {
  mainEl.innerHTML = HOME_HTML;
  bindHomeListeners();
  render();
}

function mountTaskDetail(taskId) {
  const task = getTaskById(taskId);
  if (!task) {
    alert("La tarea no existe.");
    navigate("#/");
    return;
  }
  renderTaskDetail(mainEl, taskId);
}

function handleRoute(route) {
  if (route.name === "taskDetail") {
    mountTaskDetail(route.params.id);
  } else {
    mountHome();
  }
}

bindSidebarListeners();
onRouteChange(handleRoute);
handleRoute(getRoute());
