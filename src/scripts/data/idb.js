// Minimal wrapper untuk IndexedDB
const DB_NAME = 'story-db';
const DB_VERSION = 1;
const STORE_STORIES = 'stories';
const STORE_OUTBOX = 'outbox';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_STORIES)) {
        db.createObjectStore(STORE_STORIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        db.createObjectStore(STORE_OUTBOX, { autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function addStoryLocal(story) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_STORIES, 'readwrite');
    tx.objectStore(STORE_STORIES).put(story);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

export async function getAllStories() {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_STORIES, 'readonly');
    const req = tx.objectStore(STORE_STORIES).getAll();
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

export async function deleteStory(id) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_STORIES, 'readwrite');
    tx.objectStore(STORE_STORIES).delete(id);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

// for offline create queue
export async function queueForSync(data) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_OUTBOX, 'readwrite');
    tx.objectStore(STORE_OUTBOX).add(data);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

export async function getOutboxAll() {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_OUTBOX, 'readonly');
    const req = tx.objectStore(STORE_OUTBOX).getAll();
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

export async function clearOutbox() {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE_OUTBOX, 'readwrite');
    tx.objectStore(STORE_OUTBOX).clear();
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}
