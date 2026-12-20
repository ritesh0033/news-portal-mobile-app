/**
 * Web implementation of `kv` (`src/lib/storage.ts`).
 * Avoids importing `expo-sqlite/kv-store`, whose WASM worker cannot run synchronously
 * during module initialization on web. Uses `localStorage` with an in-memory fallback.
 */
const memory = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      return globalThis.localStorage.getItem(key);
    }
  } catch {
    // Storage blocked (e.g. restricted iframe or private mode) — fall back to memory.
  }
  return memory.get(key) ?? null;
}

function writeRaw(key: string, value: string): void {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(key, value);
      return;
    }
  } catch {
    // Storage full or blocked — fall back to memory.
  }
  memory.set(key, value);
}

function removeRaw(key: string): void {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.removeItem(key);
      return;
    }
  } catch {
    // Storage blocked — fall back to memory.
  }
  memory.delete(key);
}

export const kv = {
  getString(key: string): string | null {
    return readRaw(key);
  },
  setString(key: string, value: string): void {
    writeRaw(key, value);
  },
  remove(key: string): void {
    removeRaw(key);
  },
  getJSON<T>(key: string): T | null {
    const raw = readRaw(key);
    if (raw == null) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  setJSON(key: string, value: unknown): void {
    writeRaw(key, JSON.stringify(value));
  },
};
