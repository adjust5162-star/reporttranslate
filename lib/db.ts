import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import type { ChunkRecord, FileRecord, FileStatus } from "./types";

const dataDir = path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, "translations.db"));
db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY, originalName TEXT NOT NULL, outputName TEXT NOT NULL, status TEXT NOT NULL,
  totalPages INTEGER NOT NULL, currentModel TEXT, apiStatus TEXT NOT NULL DEFAULT '대기 중',
  errorLog TEXT NOT NULL DEFAULT '[]', startedAt TEXT, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS chunks (
  id INTEGER PRIMARY KEY AUTOINCREMENT, fileId TEXT NOT NULL, pageNumber INTEGER NOT NULL,
  chunkIndex INTEGER NOT NULL, originalText TEXT NOT NULL, translatedText TEXT, hash TEXT NOT NULL,
  status TEXT NOT NULL, model TEXT, isReference INTEGER NOT NULL DEFAULT 0, error TEXT,
  createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL, UNIQUE(fileId, chunkIndex)
);
CREATE INDEX IF NOT EXISTS idx_chunks_file_status ON chunks(fileId, status);
CREATE TABLE IF NOT EXISTS translation_cache (
  hash TEXT PRIMARY KEY, translatedText TEXT NOT NULL, model TEXT NOT NULL, createdAt TEXT NOT NULL
);
`);

const now = () => new Date().toISOString();

export function createFile(file: Omit<FileRecord, "createdAt" | "updatedAt" | "currentModel" | "startedAt" | "apiStatus" | "errorLog">): void {
  const timestamp = now();
  db.prepare(`INSERT INTO files (id, originalName, outputName, status, totalPages, createdAt, updatedAt)
    VALUES (@id, @originalName, @outputName, @status, @totalPages, @createdAt, @updatedAt)`)
    .run({ ...file, createdAt: timestamp, updatedAt: timestamp });
}

export function insertChunk(chunk: Omit<ChunkRecord, "id" | "createdAt" | "updatedAt" | "translatedText" | "model" | "error">): void {
  const timestamp = now();
  db.prepare(`INSERT INTO chunks (fileId,pageNumber,chunkIndex,originalText,hash,status,isReference,createdAt,updatedAt)
    VALUES (@fileId,@pageNumber,@chunkIndex,@originalText,@hash,@status,@isReference,@createdAt,@updatedAt)`)
    .run({ ...chunk, createdAt: timestamp, updatedAt: timestamp });
}

export function getFile(id: string): FileRecord | undefined {
  return db.prepare("SELECT * FROM files WHERE id = ?").get(id) as FileRecord | undefined;
}

export function getChunks(fileId: string): ChunkRecord[] {
  return db.prepare("SELECT * FROM chunks WHERE fileId = ? ORDER BY chunkIndex").all(fileId) as ChunkRecord[];
}

export function getProcessableChunks(fileId: string, failedOnly = false): ChunkRecord[] {
  const statuses = failedOnly ? "('failed')" : "('pending','failed','translating')";
  return db.prepare(`SELECT * FROM chunks WHERE fileId = ? AND status IN ${statuses} ORDER BY chunkIndex`).all(fileId) as ChunkRecord[];
}

export function updateFile(id: string, values: Partial<Pick<FileRecord, "status" | "currentModel" | "apiStatus" | "errorLog" | "startedAt">>): void {
  const entries = Object.entries(values);
  if (!entries.length) return;
  db.prepare(`UPDATE files SET ${entries.map(([key]) => `${key}=@${key}`).join(",")}, updatedAt=@updatedAt WHERE id=@id`)
    .run({ id, ...values, updatedAt: now() });
}

export function updateChunk(id: number, values: Partial<Pick<ChunkRecord, "status" | "translatedText" | "model" | "error">>): void {
  const entries = Object.entries(values);
  db.prepare(`UPDATE chunks SET ${entries.map(([key]) => `${key}=@${key}`).join(",")}, updatedAt=@updatedAt WHERE id=@id`)
    .run({ id, ...values, updatedAt: now() });
}

export function appendError(fileId: string, message: string): void {
  const file = getFile(fileId);
  const errors: string[] = file ? JSON.parse(file.errorLog) : [];
  errors.push(`${new Date().toLocaleString("ko-KR")}: ${message}`);
  updateFile(fileId, { errorLog: JSON.stringify(errors.slice(-100)) });
}

export function setFileStatus(id: string, status: FileStatus): void {
  updateFile(id, { status });
}

export function chunkCounts(fileId: string): Record<string, number> {
  const rows = db.prepare("SELECT status, COUNT(*) count FROM chunks WHERE fileId = ? GROUP BY status").all(fileId) as Array<{status:string;count:number}>;
  return Object.fromEntries(rows.map((row) => [row.status, row.count]));
}

export function cacheGet(hash: string): { translatedText: string; model: string } | undefined {
  return db.prepare("SELECT translatedText, model FROM translation_cache WHERE hash = ?").get(hash) as { translatedText: string; model: string } | undefined;
}

export function cachePut(hash: string, translatedText: string, model: string): void {
  db.prepare("INSERT OR REPLACE INTO translation_cache (hash,translatedText,model,createdAt) VALUES (?,?,?,?)")
    .run(hash, translatedText, model, now());
}
