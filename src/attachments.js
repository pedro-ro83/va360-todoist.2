// Wrapper minimo de IndexedDB para blobs de adjuntos.
// La meta vive en localStorage (state.attachments); el blob aqui.

import { uid } from "./utils.js";

const DB_NAME = "todo_attachments_db";
const DB_VERSION = 1;
const STORE = "blobs";

let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB no disponible"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("IndexedDB bloqueada"));
  });
  return dbPromise;
}

function withStore(mode, fn) {
  return openDb().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    let result;
    try {
      result = fn(store);
    } catch (e) {
      reject(e);
      return;
    }
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Transaccion abortada"));
  }));
}

// Guarda el Blob/File y devuelve su clave.
export async function saveBlob(file) {
  const key = "blob_" + uid();
  await withStore("readwrite", store => {
    store.put(file, key);
  });
  return key;
}

// Devuelve el Blob guardado o null si no existe.
export async function getBlob(blobKey) {
  if (!blobKey) return null;
  let value = null;
  await withStore("readonly", store => {
    const req = store.get(blobKey);
    req.onsuccess = () => { value = req.result || null; };
  });
  return value;
}

// Borra un blob por clave. No falla si no existe.
export async function removeBlob(blobKey) {
  if (!blobKey) return;
  await withStore("readwrite", store => {
    store.delete(blobKey);
  });
}

// Crea un object URL para un blob guardado. Devuelve "" si no existe.
export async function createObjectURL(blobKey) {
  const blob = await getBlob(blobKey);
  if (!blob) return "";
  return URL.createObjectURL(blob);
}

// Expuesto para tests manuales o utilidades: numero de blobs en DB.
export async function countBlobs() {
  let n = 0;
  await withStore("readonly", store => {
    const req = store.count();
    req.onsuccess = () => { n = req.result || 0; };
  });
  return n;
}
