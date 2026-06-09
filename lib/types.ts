export type FileStatus = "ready" | "translating" | "paused" | "completed" | "completed_with_errors";
export type ChunkStatus = "pending" | "translating" | "completed" | "failed" | "skipped";

export interface FileRecord {
  id: string;
  originalName: string;
  outputName: string;
  status: FileStatus;
  totalPages: number;
  currentModel: string | null;
  apiStatus: string;
  errorLog: string;
  startedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChunkRecord {
  id: number;
  fileId: string;
  pageNumber: number;
  chunkIndex: number;
  originalText: string;
  translatedText: string | null;
  hash: string;
  status: ChunkStatus;
  model: string | null;
  isReference: number;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}
