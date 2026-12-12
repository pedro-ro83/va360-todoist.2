import {
  getTaskById,
  projectById,
  updateTaskTitle,
  updateTaskPriority,
  updateTaskDeadline,
  updateTaskNotes,
  deleteTask,
  addSubtask,
  toggleSubtask,
  updateSubtaskTitle,
  removeSubtask,
} from "./state.js";
import { navigate } from "./router.js";

function formatCreatedAt(ts) {
  if (!ts) return "-";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function renderTaskDetail(container, taskId) {
  const task = getTaskById(taskId);
  if (!task) return false;

  container.innerHTML = "";

  const root = document.createElement("section");
  root.className = "task-detail";

  // Volver
  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.className = "btn back-btn";
  backBtn.textContent = "< Volver";
  backBtn.addEventListener("click", () => navigate("#/"));
  root.appendChild(backBtn);

  // Titulo editable inline
  const titleWrap = document.createElement("div");
  titleWrap.className = "detail-title-wrap";
  const titleEl = document.createElement("h2");
  titleEl.className = "detail-title";
  titleEl.title = "Pulsa para editar";
  titleEl.tabIndex = 0;
  titleEl.textContent = task.title;
  titleEl.addEventListener("click", () => beginTitleEdit());
  titleEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      beginTitleEdit();
    }
  });
  titleWrap.appendChild(titleEl);
  root.appendChild(titleWrap);

  function beginTitleEdit() {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "detail-title-input";
    input.value = task.title;
    input.maxLength = 200;
    titleWrap.replaceChild(input, titleEl);
    input.focus();
    input.select();

    let committed = false;
    const commit = () => {
      if (committed) return;
      committed = true;
      const val = input.value.trim();
      if (val) {
        updateTaskTitle(task.id, val);
        task.title = val;
      }
      titleEl.textContent = task.title;
      if (input.parentNode === titleWrap) {
        titleWrap.replaceChild(titleEl, input);
      }
    };
    const cancel = () => {
      if (committed) return;
      committed = true;
      titleEl.textContent = task.title;
      if (input.parentNode === titleWrap) {
        titleWrap.replaceChild(titleEl, input);
      }
    };

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancel();
      }
    });
    input.addEventListener("blur", commit);
  }

  // Meta
  const meta = document.createElement("div");
  meta.className = "detail-meta";

  const project = projectById(task.projectId);

  // Proyecto (solo texto)
  const projField = document.createElement("div");
  projField.className = "detail-field";
  const projLabel = document.createElement("label");
  projLabel.textContent = "Proyecto";
  const projValue = document.createElement("div");
  projValue.className = "detail-value";
  const projDot = document.createElement("span");
  projDot.className = "project-dot detail-project-dot";
  projDot.style.background = project.color;
  const projName = document.createElement("span");
  projName.textContent = project.name;
  projValue.appendChild(projDot);
  projValue.appendChild(projName);
  projField.appendChild(projLabel);
  projField.appendChild(projValue);
  meta.appendChild(projField);

  // Prioridad
  const prioField = document.createElement("div");
  prioField.className = "detail-field";
  const prioLabel = document.createElement("label");
  prioLabel.textContent = "Prioridad";
  const prioSelect = document.createElement("select");
  prioSelect.className = "detail-input";
  [
    { v: "low", t: "Baja" },
    { v: "med", t: "Media" },
    { v: "high", t: "Alta" },
  ].forEach(opt => {
    const o = document.createElement("option");
    o.value = opt.v;
    o.textContent = opt.t;
    if (task.priority === opt.v) o.selected = true;
    prioSelect.appendChild(o);
  });
  prioSelect.addEventListener("change", () => {
    updateTaskPriority(task.id, prioSelect.value);
    task.priority = prioSelect.value;
  });
  prioField.appendChild(prioLabel);
  prioField.appendChild(prioSelect);
  meta.appendChild(prioField);

  // Deadline
  const dlField = document.createElement("div");
  dlField.className = "detail-field";
  const dlLabel = document.createElement("label");
  dlLabel.textContent = "Fecha limite";
  const dlInput = document.createElement("input");
  dlInput.type = "date";
  dlInput.className = "detail-input";
  dlInput.value = task.deadline || "";
  dlInput.addEventListener("change", () => {
    updateTaskDeadline(task.id, dlInput.value || null);
    task.deadline = dlInput.value || null;
  });
  dlField.appendChild(dlLabel);
  dlField.appendChild(dlInput);
  meta.appendChild(dlField);

  // Creada el (readonly)
  const createdField = document.createElement("div");
  createdField.className = "detail-field";
  const createdLabel = document.createElement("label");
  createdLabel.textContent = "Creada el";
  const createdValue = document.createElement("div");
  createdValue.className = "detail-value detail-readonly";
  createdValue.textContent = formatCreatedAt(task.createdAt);
  createdField.appendChild(createdLabel);
  createdField.appendChild(createdValue);
  meta.appendChild(createdField);

  root.appendChild(meta);

  // Notas
  const notesField = document.createElement("div");
  notesField.className = "detail-field detail-field-wide";
  const notesLabel = document.createElement("label");
  notesLabel.textContent = "Notas";
  const notesInput = document.createElement("textarea");
  notesInput.className = "detail-input detail-notes";
  notesInput.rows = 4;
  notesInput.placeholder = "Anade notas sobre esta tarea...";
  notesInput.value = task.notes || "";
  notesInput.addEventListener("blur", () => {
    const val = notesInput.value;
    updateTaskNotes(task.id, val);
    task.notes = val.trim();
  });
  notesField.appendChild(notesLabel);
  notesField.appendChild(notesInput);
  root.appendChild(notesField);

  // Subtareas
  const subSection = document.createElement("section");
  subSection.className = "detail-section";
  const subHeading = document.createElement("h3");
  subHeading.className = "detail-section-title";
  subHeading.textContent = "Subtareas";
  subSection.appendChild(subHeading);

  const subListEl = document.createElement("ul");
  subListEl.className = "subtask-list";
  subSection.appendChild(subListEl);

  const subInputRow = document.createElement("form");
  subInputRow.className = "subtask-add";
  const subInput = document.createElement("input");
  subInput.type = "text";
  subInput.className = "detail-input";
  subInput.placeholder = "+ Nueva subtarea";
  subInput.maxLength = 200;
  const subAddBtn = document.createElement("button");
  subAddBtn.type = "submit";
  subAddBtn.className = "btn";
  subAddBtn.textContent = "Anadir";
  subInputRow.appendChild(subInput);
  subInputRow.appendChild(subAddBtn);
  subInputRow.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = subInput.value;
    if (addSubtask(task.id, val)) {
      // refrescar referencia local
      const refreshed = getTaskById(task.id);
      if (refreshed) task.subtasks = refreshed.subtasks;
      subInput.value = "";
      renderSubtasks();
      subInput.focus();
    }
  });
  subSection.appendChild(subInputRow);

  function renderSubtasks() {
    subListEl.innerHTML = "";
    const list = Array.isArray(task.subtasks) ? task.subtasks : [];
    if (list.length === 0) {
      const empty = document.createElement("li");
      empty.className = "subtask-empty";
      empty.textContent = "Sin subtareas todavia.";
      subListEl.appendChild(empty);
      return;
    }
    list.forEach(sub => {
      const item = document.createElement("li");
      item.className = "subtask-item" + (sub.done ? " done" : "");

      const check = document.createElement("input");
      check.type = "checkbox";
      check.className = "subtask-check";
      check.checked = !!sub.done;
      check.addEventListener("change", () => {
        toggleSubtask(task.id, sub.id);
        sub.done = !sub.done;
        item.classList.toggle("done", sub.done);
      });

      const text = document.createElement("span");
      text.className = "subtask-title";
      text.tabIndex = 0;
      text.title = "Pulsa para editar";
      text.textContent = sub.title;
      text.addEventListener("click", () => beginSubtaskEdit(sub, text, item));
      text.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          beginSubtaskEdit(sub, text, item);
        }
      });

      const del = document.createElement("button");
      del.type = "button";
      del.className = "icon-btn danger";
      del.title = "Borrar subtarea";
      del.textContent = "X";
      del.addEventListener("click", () => {
        removeSubtask(task.id, sub.id);
        task.subtasks = task.subtasks.filter(s => s.id !== sub.id);
        renderSubtasks();
      });

      item.appendChild(check);
      item.appendChild(text);
      item.appendChild(del);
      subListEl.appendChild(item);
    });
  }

  function beginSubtaskEdit(sub, textEl, itemEl) {
    const input = document.createElement("input");
    input.type = "text";
    input.className = "detail-input subtask-edit-input";
    input.value = sub.title;
    input.maxLength = 200;
    itemEl.replaceChild(input, textEl);
    input.focus();
    input.select();

    let done = false;
    const commit = () => {
      if (done) return;
      done = true;
      const val = input.value.trim();
      if (val) {
        updateSubtaskTitle(task.id, sub.id, val);
        sub.title = val;
      }
      textEl.textContent = sub.title;
      if (input.parentNode === itemEl) itemEl.replaceChild(textEl, input);
    };
    const cancel = () => {
      if (done) return;
      done = true;
      textEl.textContent = sub.title;
      if (input.parentNode === itemEl) itemEl.replaceChild(textEl, input);
    };

    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancel();
      }
    });
    input.addEventListener("blur", commit);
  }

  renderSubtasks();
  root.appendChild(subSection);

  // Comentarios (placeholder)
  const commentsSection = document.createElement("section");
  commentsSection.className = "detail-section";
  const commentsHeading = document.createElement("h3");
  commentsHeading.className = "detail-section-title";
  commentsHeading.textContent = "Comentarios";
  commentsSection.appendChild(commentsHeading);
  const commentsPh = document.createElement("div");
  commentsPh.className = "comments-placeholder";
  commentsPh.textContent = "Los comentarios estan en otra feature, proximamente.";
  commentsSection.appendChild(commentsPh);
  root.appendChild(commentsSection);

  // Borrar tarea
  const danger = document.createElement("div");
  danger.className = "detail-danger";
  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "btn btn-danger";
  delBtn.textContent = "Borrar tarea";
  delBtn.addEventListener("click", () => {
    if (confirm("Borrar esta tarea?")) {
      deleteTask(task.id);
      navigate("#/");
    }
  });
  danger.appendChild(delBtn);
  root.appendChild(danger);

  container.appendChild(root);
  return true;
}
