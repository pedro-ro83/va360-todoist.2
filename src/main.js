import "./style.css";
import { render, closeAssigneePopover } from "./render.js";
import {
  addProject,
  addTask,
  clearDoneTasks,
  setFilter,
} from "./state.js";
import { currentUserId } from "./assignment.js";

const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitle");
const taskDeadlineInput = document.getElementById("taskDeadline");
const taskPriorityInput = document.getElementById("taskPriority");
const taskAssigneeInput = document.getElementById("taskAssignee");
const taskNotesInput = document.getElementById("taskNotes");
const filtersEl = document.getElementById("filters");
const addProjectBtn = document.getElementById("addProjectBtn");
const newProjectName = document.getElementById("newProjectName");
const newProjectColor = document.getElementById("newProjectColor");
const clearDoneBtn = document.getElementById("clearDoneBtn");

taskTitleInput.addEventListener("focus", () => taskForm.classList.add("expanded"));

taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const assigneeId = taskAssigneeInput.value || null;
  const ok = addTask({
    title: taskTitleInput.value,
    notes: taskNotesInput.value,
    deadline: taskDeadlineInput.value,
    priority: taskPriorityInput.value,
    assigneeId,
    createdBy: currentUserId(),
  });
  if (!ok) return;
  taskForm.reset();
  taskPriorityInput.value = "med";
  taskAssigneeInput.value = "";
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

// Cerrar popover de asignacion al hacer click fuera
document.addEventListener("click", (e) => {
  if (e.target.closest(".assignee-popover")) return;
  if (e.target.closest(".assignee-avatar")) return;
  if (e.target.closest(".assignee-chip")) return;
  if (closeAssigneePopover()) render();
});

render();
