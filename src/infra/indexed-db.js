// Wrapper minimo de IndexedDB envolviendo onsuccess/onerror en Promises.
// Esta en la capa infra porque es el unico contacto con IndexedDB; el resto
// de la app ve solo API async a traves de los repositorios.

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

export async function putBlob(key, blob) {
  await withStore("readwrite", store => {
    store.put(blob, key);
  });
  return key;
}

export async function getBlob(key) {
  if (!key) return null;
  let value = null;
  await withStore("readonly", store => {
    const req = store.get(key);
    req.onsuccess = () => { value = req.result || null; };
  });
  return value;
}

export async function deleteBlob(key) {
  if (!key) return;
  await withStore("readwrite", store => {
    store.delete(key);
  });
}

export async function countBlobs() {
  let n = 0;
  await withStore("readonly", store => {
    const req = store.count();
    req.onsuccess = () => { n = req.result || 0; };
  });
  return n;
}
