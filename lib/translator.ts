import { translationCache } from "./cache";
import { appendError, chunkCounts, getFile, getProcessableChunks, setFileStatus, updateChunk, updateFile } from "./db";
import { randomRequestDelay } from "./delay";
import { translateWithFallback } from "./openrouter";

const activeFiles = new Set<string>();

export async function translateFile(fileId: string, failedOnly = false): Promise<void> {
  if (activeFiles.has(fileId)) return;
  activeFiles.add(fileId);
  try {
  const file = getFile(fileId);
  if (!file) throw new Error("파일을 찾을 수 없습니다.");
  updateFile(fileId, { status: "translating", apiStatus: "번역 시작", startedAt: file.startedAt ?? new Date().toISOString() });
  const chunks = getProcessableChunks(fileId, failedOnly);

  for (const chunk of chunks) {
    if (getFile(fileId)?.status === "paused") {
      updateFile(fileId, { apiStatus: "일시정지됨" });
      return;
    }
    updateChunk(chunk.id, { status: "translating", error: null });
    try {
      if (chunk.isReference) {
        updateChunk(chunk.id, { status: "skipped", translatedText: chunk.originalText, model: "original" });
        continue;
      }
      const cached = translationCache.get(chunk.hash);
      if (cached) {
        updateChunk(chunk.id, { status: "completed", translatedText: cached.translatedText, model: `cache:${cached.model}` });
        continue;
      }
      const result = await translateWithFallback(fileId, chunk.originalText);
      translationCache.set(chunk.hash, result.translatedText, result.model);
      updateChunk(chunk.id, { status: "completed", translatedText: result.translatedText, model: result.model });
      await randomRequestDelay();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      updateChunk(chunk.id, { status: "failed", error: message });
      appendError(fileId, message);
    }
  }

  const counts = chunkCounts(fileId);
  const hasRemaining = (counts.pending ?? 0) + (counts.translating ?? 0) > 0;
  setFileStatus(fileId, hasRemaining ? "ready" : (counts.failed ?? 0) > 0 ? "completed_with_errors" : "completed");
  updateFile(fileId, { apiStatus: (counts.failed ?? 0) > 0 ? "일부 번역 실패" : "번역 완료", currentModel: null });
  } finally {
    activeFiles.delete(fileId);
  }
}
