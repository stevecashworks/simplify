import fs from 'node:fs/promises';
import path from 'node:path';
import { INITIAL_SEED_DATA } from './seedData.ts';
import type { DatabaseSchema } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'simplify-db.json');

let writeQueue: Promise<void> = Promise.resolve();
let memoryCache: DatabaseSchema | null = null;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function mergeSeedDefaults(existing: Partial<DatabaseSchema>): DatabaseSchema {
  const seed = clone(INITIAL_SEED_DATA);
  return {
    adminUsers: Array.isArray(existing.adminUsers) ? existing.adminUsers : seed.adminUsers,
    projects: Array.isArray(existing.projects) ? existing.projects : seed.projects,
    services: Array.isArray(existing.services) ? existing.services : seed.services,
    processSteps: Array.isArray(existing.processSteps) ? existing.processSteps : seed.processSteps,
    homepage: existing.homepage ? { ...seed.homepage, ...existing.homepage } : seed.homepage,
    about: existing.about ? { ...seed.about, ...existing.about } : seed.about,
    settings: existing.settings
      ? {
          ...seed.settings,
          ...existing.settings,
          navVisibility: {
            ...seed.settings.navVisibility,
            ...(existing.settings.navVisibility || {}),
          },
          seo: {
            ...seed.settings.seo,
            ...(existing.settings.seo || {}),
          },
        }
      : seed.settings,
    enquiries: Array.isArray(existing.enquiries) ? existing.enquiries : seed.enquiries,
    media: Array.isArray(existing.media) ? existing.media : seed.media,
  };
}

async function persistToDisk(data: DatabaseSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tempPath, DB_FILE);
}

export async function initDatabase(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    memoryCache = mergeSeedDefaults(parsed);
  } catch {
    memoryCache = clone(INITIAL_SEED_DATA);
    await persistToDisk(memoryCache);
  }
}

export async function readDb(): Promise<DatabaseSchema> {
  if (!memoryCache) {
    await initDatabase();
  }
  return clone(memoryCache!);
}

export async function mutateDb<T>(updater: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
  let result!: T;
  const operation = async () => {
    if (!memoryCache) {
      await initDatabase();
    }
    const draft = clone(memoryCache!);
    result = await updater(draft);
    await persistToDisk(draft);
    memoryCache = draft;
  };

  writeQueue = writeQueue.then(operation, operation);
  await writeQueue;
  return result;
}
