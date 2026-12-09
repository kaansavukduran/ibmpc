// Keeps the floppies' contents in the browser (IndexedDB) so files survive a reload.
const DB = "ibmpc-disks";
const STORE = "disks";

function open() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function tx(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(req?.result);
    t.onerror = () => reject(t.error);
  });
}

export const saveDisk = (name, buf) => tx("readwrite", (s) => s.put(buf.slice(0), name)).catch(() => null);
export const loadDisk = (name) => tx("readonly", (s) => s.get(name)).catch(() => null);
export const clearDisks = () => tx("readwrite", (s) => s.clear()).catch(() => null);
