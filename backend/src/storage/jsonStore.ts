import { promises as fs } from 'fs';
import path from 'path';

const STORE_DIR = path.resolve(process.cwd(), 'data');

export interface JsonStore<T> {
  read(): Promise<T>;
  update(updater: (current: T) => T | Promise<T>): Promise<T>;
}

/**
 * Creates a cached, write-serialized JSON file store.
 * Reads are served from memory after the first load; mutations run sequentially
 * inside the queue so concurrent writes never suffer lost updates.
 */
export function createJsonStore<T>(
  filename: string,
  defaultState: () => T,
  normalize: (raw: Partial<T>) => T
): JsonStore<T> {
  const storeFile = path.join(STORE_DIR, filename);
  let cached: T | null = null;
  let loadPromise: Promise<T> | null = null;
  let queue: Promise<void> = Promise.resolve();

  async function ensureFile(): Promise<void> {
    await fs.mkdir(STORE_DIR, { recursive: true });
    try {
      await fs.access(storeFile);
    } catch {
      await fs.writeFile(storeFile, JSON.stringify(defaultState(), null, 2), 'utf8');
    }
  }

  async function loadFromDisk(): Promise<T> {
    await ensureFile();
    const raw = await fs.readFile(storeFile, 'utf8');
    try {
      const parsed = JSON.parse(raw) as Partial<T>;
      cached = normalize(parsed);
    } catch {
      cached = defaultState();
    }
    return cached;
  }

  async function read(): Promise<T> {
    if (cached !== null) return cached;
    if (!loadPromise) {
      loadPromise = loadFromDisk().finally(() => {
        loadPromise = null;
      });
    }
    return loadPromise;
  }

  function update(updater: (current: T) => T | Promise<T>): Promise<T> {
    const task = queue.then(async () => {
      const current = await read();
      const next = await updater(current);
      await ensureFile();
      await fs.writeFile(storeFile, JSON.stringify(next, null, 2), 'utf8');
      cached = next;
      return next;
    });
    // Keep queue healthy even if one write fails.
    queue = task.then(
      () => undefined,
      () => undefined
    );
    return task;
  }

  return { read, update };
}
