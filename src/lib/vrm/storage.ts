export type SavedVrmMeta = {
  id: string;
  name: string;
  size: number;
  savedAt: number;
};

export type SavedVrmRecord = SavedVrmMeta & {
  buffer: ArrayBuffer;
};

const DB_NAME = "nsproduce_vrm_studio";
const DB_VERSION = 1;
const STORE_NAME = "vrm_models";
const MAX_SAVED_MODELS = 5;

function openVrmDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

function makeModelId(name: string, size: number): string {
  return `${name}::${size}`;
}

export async function listSavedVrmMetas(): Promise<SavedVrmMeta[]> {
  try {
    const db = await openVrmDb();
    return await new Promise<SavedVrmMeta[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const metas: SavedVrmMeta[] = [];
      const cursorReq = store.openCursor();

      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          const val = cursor.value as SavedVrmRecord;
          metas.push({
            id: val.id,
            name: val.name,
            size: val.size,
            savedAt: val.savedAt,
          });
          cursor.continue();
        } else {
          metas.sort((a, b) => b.savedAt - a.savedAt);
          resolve(metas);
        }
      };
      cursorReq.onerror = () => reject(cursorReq.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}

export async function loadSavedVrmBuffer(
  id: string
): Promise<SavedVrmRecord | null> {
  try {
    const db = await openVrmDb();
    return await new Promise<SavedVrmRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => {
        const rec = req.result as SavedVrmRecord | undefined;
        resolve(rec ?? null);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function saveVrmToStorage(
  name: string,
  buffer: ArrayBuffer
): Promise<SavedVrmMeta[]> {
  try {
    const db = await openVrmDb();
    const id = makeModelId(name, buffer.byteLength);
    // Copy buffer so subsequent detached transfers won't corrupt stored bytes
    const storedCopy = buffer.slice(0);
    const record: SavedVrmRecord = {
      id,
      name,
      size: storedCopy.byteLength,
      savedAt: Date.now(),
      buffer: storedCopy,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });

    // Enforce max history limit (remove oldest beyond MAX_SAVED_MODELS)
    const metas = await listSavedVrmMetas();
    if (metas.length > MAX_SAVED_MODELS) {
      const toDelete = metas.slice(MAX_SAVED_MODELS);
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        const store = tx.objectStore(STORE_NAME);
        for (const old of toDelete) {
          store.delete(old.id);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return metas.slice(0, MAX_SAVED_MODELS);
    }

    db.close();
    return metas;
  } catch {
    // Silently ignore QuotaExceededError / private browsing restrictions
    return listSavedVrmMetas();
  }
}

export async function deleteSavedVrm(id: string): Promise<SavedVrmMeta[]> {
  try {
    const db = await openVrmDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  return listSavedVrmMetas();
}
