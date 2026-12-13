// Seccion de comentarios + adjuntos que se pinta dentro del detalle de
// tarea. Hace drag&drop de ficheros, lista los comentarios con sus chips
// y revoca los object URLs al re-renderizar.

import * as commentsService from "../services/comments.service.js";
import * as identityService from "../services/identity.service.js";
import { createAvatar } from "./user-avatar.js";

const MAX_MB = 20;
let activeObjectUrls = [];

function revokeAll() {
  for (const url of activeObjectUrls) URL.revokeObjectURL(url);
  activeObjectUrls = [];
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function formatRelative(ms) {
  const diff = Date.now() - ms;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "ahora";
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `hace ${days} d`;
  return new Date(ms).toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
}

export async function renderCommentsSection(hostEl, taskId) {
  revokeAll();
  hostEl.innerHTML = "";

  const [comments, users] = await Promise.all([
    commentsService.listByTaskId(taskId),
    identityService.listUsers(),
  ]);

  const section = document.createElement("div");
  section.className = "comments-section";

  const list = document.createElement("div");
  list.className = "comments-list";

  if (comments.length === 0) {
    const empty = document.createElement("div");
    empty.className = "comments-empty";
    empty.textContent = "Aun no hay comentarios.";
    list.appendChild(empty);
  } else {
    for (const c of comments) {
      list.appendChild(await renderComment(c, users, taskId, hostEl));
    }
  }

  section.appendChild(list);
  section.appendChild(renderForm(taskId, hostEl));

  hostEl.appendChild(section);
}

async function renderComment(c, users, taskId, hostEl) {
  const row = document.createElement("div");
  row.className = "comment";

  const author = users.find(u => u.id === c.authorId) || null;
  row.appendChild(createAvatar(author, 32));

  const main = document.createElement("div");
  main.className = "comment-main";

  const header = document.createElement("div");
  header.className = "comment-header";
  const name = document.createElement("span");
  name.className = "comment-author";
  name.textContent = author ? author.name : "Anonimo";
  const time = document.createElement("span");
  time.className = "comment-time";
  time.textContent = formatRelative(c.createdAt);
  header.append(name, time);
  main.appendChild(header);

  if (c.text) {
    const text = document.createElement("div");
    text.className = "comment-text";
    text.textContent = c.text;
    main.appendChild(text);
  }

  if (c.attachmentIds && c.attachmentIds.length > 0) {
    const atts = document.createElement("div");
    atts.className = "comment-attachments";
    for (const attId of c.attachmentIds) {
      const meta = await commentsService.getAttachmentMeta(attId);
      if (!meta) continue;
      atts.appendChild(await renderAttachmentChip(meta));
    }
    main.appendChild(atts);
  }

  const del = document.createElement("button");
  del.type = "button";
  del.className = "icon-btn danger comment-delete";
  del.textContent = "X";
  del.title = "Borrar comentario";
  del.addEventListener("click", async () => {
    if (!confirm("Borrar este comentario?")) return;
    await commentsService.deleteComment(c.id);
    await renderCommentsSection(hostEl, taskId);
  });

  row.append(main, del);
  return row;
}

async function renderAttachmentChip(meta) {
  const chip = document.createElement("div");
  chip.className = "attachment-chip";

  if (meta.mime.startsWith("image/")) {
    const url = await commentsService.createAttachmentURL(meta.id);
    if (url) {
      activeObjectUrls.push(url);
      const img = document.createElement("img");
      img.src = url;
      img.alt = meta.name;
      img.className = "attachment-thumb";
      chip.appendChild(img);
    }
  } else {
    const icon = document.createElement("span");
    icon.className = "attachment-icon";
    icon.textContent = iconFor(meta.mime);
    chip.appendChild(icon);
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

  const dl = document.createElement("button");
  dl.type = "button";
  dl.className = "btn btn-icon attachment-download";
  dl.textContent = "v";
  dl.title = "Descargar";
  dl.addEventListener("click", async () => {
    const url = await commentsService.createAttachmentURL(meta.id);
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = meta.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  chip.append(info, dl);
  return chip;
}

function iconFor(mime) {
  if (mime === "application/pdf") return "PDF";
  if (mime.startsWith("text/")) return "TXT";
  if (mime.includes("word") || mime.includes("document")) return "DOC";
  if (mime.includes("sheet") || mime.includes("excel")) return "XLS";
  return "...";
}

function renderForm(taskId, hostEl) {
  const form = document.createElement("div");
  form.className = "comment-form";

  const textarea = document.createElement("textarea");
  textarea.placeholder = "Escribe un comentario...";
  textarea.rows = 2;

  const selectedFiles = [];
  const selectedList = document.createElement("div");
  selectedList.className = "selected-files";

  function refreshSelected() {
    selectedList.innerHTML = "";
    selectedFiles.forEach((f, i) => {
      const chip = document.createElement("span");
      chip.className = "selected-file";
      chip.textContent = `${f.name} (${formatSize(f.size)}) `;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "icon-btn";
      rm.textContent = "x";
      rm.addEventListener("click", () => {
        selectedFiles.splice(i, 1);
        refreshSelected();
      });
      chip.appendChild(rm);
      selectedList.appendChild(chip);
    });
  }

  function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    const limit = MAX_MB * 1024 * 1024;
    const rejected = [];
    for (const f of files) {
      if (f.size > limit) rejected.push(f.name);
      else selectedFiles.push(f);
    }
    if (rejected.length > 0) {
      alert(`Ficheros descartados (max ${MAX_MB} MB):\n` + rejected.join("\n"));
    }
    refreshSelected();
  }

  const dropzone = document.createElement("label");
  dropzone.className = "file-dropzone";
  dropzone.textContent = "Arrastra ficheros aqui o pulsa para elegir";
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.multiple = true;
  fileInput.style.display = "none";
  dropzone.appendChild(fileInput);
  fileInput.addEventListener("change", () => handleFiles(fileInput.files));

  dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragging"); });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragging"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragging");
    handleFiles(e.dataTransfer.files);
  });

  const submit = document.createElement("button");
  submit.type = "button";
  submit.className = "btn btn-primary";
  submit.textContent = "Comentar";
  submit.addEventListener("click", async () => {
    const text = textarea.value.trim();
    if (!text && selectedFiles.length === 0) return;
    const { rejected } = await commentsService.addComment(taskId, { text, files: selectedFiles });
    if (rejected.length > 0) {
      alert(`Ficheros no subidos (max ${MAX_MB} MB):\n` + rejected.join("\n"));
    }
    textarea.value = "";
    selectedFiles.length = 0;
    await renderCommentsSection(hostEl, taskId);
  });

  form.append(textarea, dropzone, selectedList, submit);
  return form;
}
