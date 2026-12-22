import fs from 'node:fs/promises';
import path from 'node:path';
import { Binary, MongoClient, type Db } from 'mongodb';
import { INITIAL_SEED_DATA } from './seedData.ts';
import type { DatabaseSchema } from './types.ts';

const DEFAULT_DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'simplify-data')
  : path.resolve(process.cwd(), 'data');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : DEFAULT_DATA_DIR;
const DB_FILE = path.join(DATA_DIR, 'simplify-db.json');
const BUNDLED_DB_FILE = path.resolve(process.cwd(), 'data', 'simplify-db.json');

const STATE_COLLECTION = 'studio_state';
const STATE_DOC_ID = 'simplify-state';
const MEDIA_COLLECTION = 'studio_media_blobs';
const SAFE_UPLOAD_FILENAME_RE = /^[0-9a-f-]{36}\.(jpg|png|webp)$/i;

interface StateDocument {
  _id: string;
  data: DatabaseSchema;
  updatedAt: string;
}

interface MediaBlobDocument {
  _id: string;
  mimeType: string;
  data: Binary;
  createdAt: string;
}

declare global {
  // Reuse the MongoDB client across hot reloads and warm serverless invocations.
  var __simplifyMongoClientPromise: Promise<MongoClient> | undefined;
}

let writeQueue: Promise<void> = Promise.resolve();
let memoryCache: DatabaseSchema | null = null;

function getMongoUri(): string {
  return (process.env.MONGODB_URI || '').trim();
}

export function isMongoEnabled(): boolean {
  return getMongoUri().length > 0;
}

function resolveMongoDbName(uri: string): string {
  const override = (process.env.MONGODB_DB_NAME || '').trim();
  if (override) return override;
  try {
    const parsed = new URL(uri);
    const dbPath = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    if (dbPath) return decodeURIComponent(dbPath);
  } catch {
    // Fall back to default database name if URI parsing fails.
  }
  return 'simplify_dev';
}

async function getMongoDb(): Promise<Db> {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error('MONGODB_URI is not configured.');
  }

  if (!globalThis.__simplifyMongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    globalThis.__simplifyMongoClientPromise = client.connect().catch((err) => {
      globalThis.__simplifyMongoClientPromise = undefined;
      throw err;
    });
  }

  const client = await globalThis.__simplifyMongoClientPromise;
  return client.db(resolveMongoDbName(uri));
}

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

async function loadInitialSeed(): Promise<DatabaseSchema> {
  for (const candidate of [DB_FILE, BUNDLED_DB_FILE]) {
    try {
      const raw = await fs.readFile(candidate, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      return mergeSeedDefaults(parsed);
    } catch {
      // Try next candidate or fall back to built-in seed data.
    }
  }
  return clone(INITIAL_SEED_DATA);
}

async function persistToDisk(data: DatabaseSchema): Promise<void> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tempPath = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tempPath, DB_FILE);
  } catch (err) {
    if (process.env.VERCEL) {
      console.warn('Unable to persist database to serverless disk; continuing in memory.', err);
      return;
    }
    throw err;
  }
}

async function readOrSeedMongo(): Promise<DatabaseSchema> {
  const db = await getMongoDb();
  const collection = db.collection<StateDocument>(STATE_COLLECTION);
  const existing = await collection.findOne({ _id: STATE_DOC_ID });

  if (existing?.data) {
    return mergeSeedDefaults(existing.data);
  }

  const seeded = await loadInitialSeed();
  const now = new Date().toISOString();
  try {
    await collection.updateOne(
      { _id: STATE_DOC_ID },
      { $setOnInsert: { _id: STATE_DOC_ID, data: seeded, updatedAt: now } },
      { upsert: true }
    );
  } catch (err: unknown) {
    // Handle concurrent first-boot insert race cleanly.
    const code = typeof err === 'object' && err !== null && 'code' in err ? (err as { code?: number }).code : undefined;
    if (code !== 11000) {
      throw err;
    }
  }

  const fresh = await collection.findOne({ _id: STATE_DOC_ID });
  return fresh?.data ? mergeSeedDefaults(fresh.data) : seeded;
}

export async function initDatabase(): Promise<void> {
  if (isMongoEnabled()) {
    memoryCache = await readOrSeedMongo();
    return;
  }

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // Directory may not be writable in read-only serverless environments.
  }

  memoryCache = await loadInitialSeed();
  try {
    await fs.access(DB_FILE);
  } catch {
    await persistToDisk(memoryCache);
  }
}

export async function readDb(): Promise<DatabaseSchema> {
  if (isMongoEnabled()) {
    const fresh = await readOrSeedMongo();
    memoryCache = fresh;
    return clone(fresh);
  }

  if (!memoryCache) {
    await initDatabase();
  }
  return clone(memoryCache!);
}

export async function mutateDb<T>(updater: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
  let result!: T;
  const operation = async () => {
    if (isMongoEnabled()) {
      const db = await getMongoDb();
      const collection = db.collection<StateDocument>(STATE_COLLECTION);
      const current = await readOrSeedMongo();
      const draft = clone(current);
      result = await updater(draft);
      await collection.replaceOne(
        { _id: STATE_DOC_ID },
        { data: draft, updatedAt: new Date().toISOString() },
        { upsert: true }
      );
      memoryCache = draft;
      return;
    }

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

export function isValidUploadFilename(filename: string): boolean {
  return SAFE_UPLOAD_FILENAME_RE.test(filename);
}

export async function saveMediaBlob(filename: string, mimeType: string, buffer: Buffer): Promise<void> {
  if (!isValidUploadFilename(filename)) {
    throw new Error('Invalid media filename.');
  }
  const db = await getMongoDb();
  const collection = db.collection<MediaBlobDocument>(MEDIA_COLLECTION);
  await collection.replaceOne(
    { _id: filename },
    {
      mimeType,
      data: new Binary(buffer),
      createdAt: new Date().toISOString(),
    },
    { upsert: true }
  );
}

export async function getMediaBlob(
  filename: string
): Promise<{ mimeType: string; data: Buffer } | null> {
  if (!isValidUploadFilename(filename)) {
    return null;
  }
  const db = await getMongoDb();
  const collection = db.collection<MediaBlobDocument>(MEDIA_COLLECTION);
  const doc = await collection.findOne({ _id: filename });
  if (!doc) return null;
  const rawBuffer =
    doc.data instanceof Binary
      ? Buffer.from(doc.data.buffer.subarray(0, doc.data.position))
      : Buffer.from(doc.data as unknown as Uint8Array);
  return { mimeType: doc.mimeType, data: rawBuffer };
}

export async function deleteMediaBlob(filename: string): Promise<void> {
  if (!isValidUploadFilename(filename)) {
    return;
  }
  const db = await getMongoDb();
  const collection = db.collection<MediaBlobDocument>(MEDIA_COLLECTION);
  await collection.deleteOne({ _id: filename });
}
