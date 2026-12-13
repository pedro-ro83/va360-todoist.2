// Punto de entrada. Garantiza el esquema v2 en localStorage, cablea los
// listeners del DOM declarado en index.html, llama a servicios y re-pinta
// via render(). No toca localStorage directamente.

import "./style.css";
import { ensureSchema } from "./infra/local-storage.js";
import { render } from "./ui/render.js";
import * as projectsService from "./services/projects.service.js";
import * as tasksService from "./services/tasks.service.js";
import * as settingsService from "./services/settings.service.js";

ensureSchema();

const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitle");
const taskDeadlineInput = document.getElementById("taskDeadline");
const taskPriorityInput = document.getElementById("taskPriority");
const taskNotesInput = document.getElementById("taskNotes");
const filtersEl = document.getElementById("filters");
const addProjectBtn = document.getElementById("addProjectBtn");
const newProjectName = document.getElementById("newProjectName");
const newProjectColor = document.getElementById("newProjectColor");
const clearDoneBtn = document.getElementById("clearDoneBtn");

taskTitleInput.addEventListener("focus", () => taskForm.classList.add("expanded"));

taskForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const task = await tasksService.addTask({
    title: taskTitleInput.value,
    notes: taskNotesInput.value,
    deadline: taskDeadlineInput.value,
    priority: taskPriorityInput.value,
  });
  if (!task) return;
  taskForm.reset();
  taskPriorityInput.value = "med";
  taskForm.classList.remove("expanded");
  await render();
});

addProjectBtn.addEventListener("click", async () => {
  const created = await projectsService.addProject({
    name: newProjectName.value,
    color: newProjectColor.value,
  });
  if (created) {
    newProjectName.value = "";
    await render();
  }
});

newProjectName.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    addProjectBtn.click();
  }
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

render();
