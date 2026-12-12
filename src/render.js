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
import { daysUntil, formatDeadline, priorityLabel, SOON_DAYS } from "./utils.js";
import {
  listComments,
  addComment,
  deleteComment,
  getAttachmentMeta,
  getAttachmentBlob,
  MAX_ATTACHMENT_SIZE,
} from "./comments.js";
import { createObjectURL } from "./attachments.js";

const projectListEl = document.getElementById("projectList");
const taskListEl = document.getElementById("taskList");
const titleTextEl = document.getElementById("titleText");
const titleColorEl = document.getElementById("titleColor");

// URLs de objeto creadas durante el render. Se revocan antes del siguiente render.
let activeObjectUrls = [];
// IDs de tarea cuya seccion "Comentarios y adjuntos" esta abierta.
// Se preserva entre renders para no perder el estado al actuar sobre un comentario.
const expandedTaskIds = new Set();

function trackObjectUrl(url) {
  if (url) activeObjectUrls.push(url);
  return url;
}

function revokeTrackedObjectUrls() {
  for (const url of activeObjectUrls) {
    try { URL.revokeObjectURL(url); } catch { /* noop */ }
  }
  activeObjectUrls = [];
}

export function render() {
  revokeTrackedObjectUrls();
  renderProjects();
  renderHeader();
  renderTasks();
}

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

    const commentCount = state.comments.filter(c => c.taskId === t.id).length;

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
        <details class="comments-section"${expandedTaskIds.has(t.id) ? " open" : ""}>
          <summary class="comments-summary">Comentarios y adjuntos <span class="comments-count"></span></summary>
          <div class="comments-body"></div>
        </details>
      </div>
      <div class="task-actions">
        <button class="icon-btn" title="Editar">E</button>
        <button class="icon-btn danger" title="Borrar">X</button>
      </div>
    `;
    card.querySelector(".task-title").textContent = t.title;
    if (t.notes) card.querySelector(".task-notes").textContent = t.notes;
    card.querySelector(".proj-name").textContent = project.name;
    card.querySelector(".comments-count").textContent = commentCount ? `(${commentCount})` : "";

    card.querySelector(".task-check").addEventListener("change", () => { toggleTask(t.id); render(); });
    const [editBtn, delBtn] = card.querySelectorAll(".icon-btn");
    editBtn.addEventListener("click", () => {
      const nn = prompt("Editar tarea:", t.title);
      if (nn !== null) { updateTaskTitle(t.id, nn); render(); }
    });
    delBtn.addEventListener("click", () => {
      if (confirm("Borrar esta tarea?")) { deleteTask(t.id); render(); }
    });

    const details = card.querySelector("details.comments-section");
    const body = card.querySelector(".comments-body");
    // Pintado perezoso: hidratamos al primer open y re-pintamos al re-abrir.
    const hydrate = () => { renderCommentsSection(t.id, body); };
    details.addEventListener("toggle", () => {
      if (details.open) {
        expandedTaskIds.add(t.id);
        hydrate();
      } else {
        expandedTaskIds.delete(t.id);
      }
    });
    if (details.open) hydrate();

    taskListEl.appendChild(card);
  });
}

// Pinta el contenido interior del <details> de una tarea.
async function renderCommentsSection(taskId, container) {
  container.innerHTML = "";

  const list = document.createElement("div");
  list.className = "comments-list";
  container.appendChild(list);

  const comments = await listComments(taskId);
  if (comments.length === 0) {
    const empty = document.createElement("div");
    empty.className = "comments-empty";
    empty.textContent = "Aun no hay comentarios.";
    list.appendChild(empty);
  } else {
    for (const c of comments) {
      list.appendChild(await buildCommentEl(c));
    }
  }

  container.appendChild(buildCommentForm(taskId, container));
}

function authorName(authorId) {
  if (!authorId) return "Anonimo";
  const users = Array.isArray(state.users) ? state.users : [];
  const u = users.find(x => x && x.id === authorId);
  return u && u.name ? u.name : "Anonimo";
}

function formatRelative(ts) {
  const diff = Date.now() - ts;
  const s = Math.floor(diff / 1000);
  if (s < 60) return "hace unos segundos";
  const m = Math.floor(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `hace ${d} d`;
  const date = new Date(ts);
  return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function buildCommentEl(comment) {
  const el = document.createElement("div");
  el.className = "comment";

  const header = document.createElement("div");
  header.className = "comment-header";
  const author = document.createElement("span");
  author.className = "comment-author";
  author.textContent = authorName(comment.authorId);
  const when = document.createElement("span");
  when.className = "comment-when";
  when.textContent = formatRelative(comment.createdAt);
  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "icon-btn danger comment-delete";
  delBtn.title = "Borrar comentario";
  delBtn.textContent = "X";
  delBtn.addEventListener("click", async () => {
    if (!confirm("Borrar este comentario y sus adjuntos?")) return;
    await deleteComment(comment.id);
    // Re-render completo: afecta a contador en el card.
    render();
  });
  header.append(author, when, delBtn);
  el.appendChild(header);

  if (comment.text) {
    const body = document.createElement("div");
    body.className = "comment-text";
    body.textContent = comment.text;
    el.appendChild(body);
  }

  const atts = (comment.attachmentIds || [])
    .map(getAttachmentMeta)
    .filter(Boolean);
  if (atts.length > 0) {
    const row = document.createElement("div");
    row.className = "attachment-row";
    for (const meta of atts) {
      row.appendChild(await buildAttachmentChip(meta));
    }
    el.appendChild(row);
  }
  return el;
}

async function buildAttachmentChip(meta) {
  const chip = document.createElement("div");
  chip.className = "attachment-chip";

  if (meta.mime && meta.mime.startsWith("image/")) {
    const img = document.createElement("img");
    img.className = "attachment-thumb";
    img.alt = "";
    img.width = 80;
    img.height = 80;
    const url = await createObjectURL(meta.blobKey);
    if (url) {
      trackObjectUrl(url);
      img.src = url;
    }
    chip.appendChild(img);
  }

  const info = document.createElement("div");
  info.className = "attachment-info";
  const name = document.createElement("div");
  name.className = "attachment-name";
  name.textContent = meta.name;
  const size = document.createElement("div");
  size.className = "attachment-size";
  size.textContent = formatSize(meta.size);
  info.append(name, size);
  chip.appendChild(info);

  const dl = document.createElement("button");
  dl.type = "button";
  dl.className = "btn attachment-download";
  dl.textContent = "Descargar";
  dl.addEventListener("click", async () => {
    const blob = await getAttachmentBlob(meta.id);
    if (!blob) { alert("No se encontro el fichero adjunto."); return; }
    const tmpUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = tmpUrl;
    a.download = meta.name || "adjunto";
    document.body.appendChild(a);
    a.click();
    a.remove();
    // Liberamos tras un tick para no cortar la descarga.
    setTimeout(() => URL.revokeObjectURL(tmpUrl), 1000);
  });
  chip.appendChild(dl);

  return chip;
}

function buildCommentForm(taskId, container) {
  const form = document.createElement("form");
  form.className = "comment-form";
  form.noValidate = true;

  const textarea = document.createElement("textarea");
  textarea.className = "comment-input";
  textarea.rows = 2;
  textarea.placeholder = "Escribe un comentario...";
  form.appendChild(textarea);

  const dropzone = document.createElement("label");
  dropzone.className = "file-dropzone";
  dropzone.innerHTML = `
    <span class="dropzone-text">Suelta ficheros aqui o haz clic para seleccionar (max 20 MB)</span>
    <input type="file" multiple hidden />
  `;
  const fileInput = dropzone.querySelector("input[type=file]");
  form.appendChild(dropzone);

  const selectedList = document.createElement("ul");
  selectedList.className = "selected-files";
  form.appendChild(selectedList);

  // Array mutable de ficheros pendientes (sumamos los drag&drop y los del input).
  let pending = [];

  function refreshSelected() {
    selectedList.innerHTML = "";
    pending.forEach((f, i) => {
      const li = document.createElement("li");
      li.className = "selected-file";
      const name = document.createElement("span");
      name.className = "selected-file-name";
      name.textContent = `${f.name} (${formatSize(f.size)})`;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "icon-btn danger";
      rm.textContent = "X";
      rm.addEventListener("click", () => {
        pending.splice(i, 1);
        refreshSelected();
      });
      li.append(name, rm);
      if (f.size > MAX_ATTACHMENT_SIZE) {
        li.classList.add("too-big");
        const warn = document.createElement("span");
        warn.className = "selected-file-warn";
        warn.textContent = " supera 20 MB";
        name.appendChild(warn);
      }
      selectedList.appendChild(li);
    });
  }

  fileInput.addEventListener("change", () => {
    if (fileInput.files) pending.push(...Array.from(fileInput.files));
    fileInput.value = "";
    refreshSelected();
  });

  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragging");
  });
  dropzone.addEventListener("dragleave", () => {
    dropzone.classList.remove("dragging");
  });
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragging");
    if (e.dataTransfer && e.dataTransfer.files) {
      pending.push(...Array.from(e.dataTransfer.files));
      refreshSelected();
    }
  });

  const actions = document.createElement("div");
  actions.className = "comment-form-actions";
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "btn btn-primary";
  submit.textContent = "Comentar";
  actions.appendChild(submit);
  form.appendChild(actions);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = textarea.value;
    const tooBig = pending.find(f => f.size > MAX_ATTACHMENT_SIZE);
    if (tooBig) {
      alert(`"${tooBig.name}" supera el limite de 20 MB.`);
      return;
    }
    if (!text.trim() && pending.length === 0) {
      alert("Escribe un comentario o adjunta un fichero.");
      return;
    }
    submit.disabled = true;
    try {
      await addComment(taskId, { text, files: pending });
      pending = [];
      textarea.value = "";
      refreshSelected();
      // Re-render completo para actualizar contador en el card.
      render();
    } catch (err) {
      alert(err && err.message ? err.message : "No se pudo guardar el comentario.");
    } finally {
      submit.disabled = false;
    }
  });

  return form;
}
