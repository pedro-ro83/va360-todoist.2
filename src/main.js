import "./style.css";
import { render } from "./render.js";
import {
  addProject,
  addTask,
  clearDoneTasks,
  setFilter,
} from "./state.js";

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
