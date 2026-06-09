import { NextRequest, NextResponse } from "next/server";
import { chunkCounts, getChunks, getFile } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const fileId = request.nextUrl.searchParams.get("fileId");
  const file = fileId ? getFile(fileId) : undefined;
  if (!file) return NextResponse.json({ error: "파일을 찾을 수 없습니다." }, { status: 404 });
  const chunks = getChunks(file.id);
  const counts = chunkCounts(file.id);
  const done = (counts.completed ?? 0) + (counts.skipped ?? 0);
  const active = chunks.find((chunk) => chunk.status === "translating") ?? chunks.find((chunk) => chunk.status === "pending");
  const elapsed = file.startedAt ? (Date.now() - new Date(file.startedAt).getTime()) / 1000 : 0;
  const secondsPerChunk = done > 0 ? elapsed / done : 0;
  const remaining = Math.max(0, chunks.length - done - (counts.failed ?? 0));
  return NextResponse.json({
    fileId: file.id,
    originalName: file.originalName,
    status: file.status,
    apiStatus: file.apiStatus,
    currentModel: file.currentModel,
    totalPages: file.totalPages,
    currentPage: active?.pageNumber ?? file.totalPages,
    currentChunk: active ? active.chunkIndex + 1 : chunks.length,
    totalChunks: chunks.length,
    completedChunks: done,
    failedChunks: counts.failed ?? 0,
    percent: chunks.length ? Math.round((done / chunks.length) * 100) : 0,
    estimatedSeconds: Math.round(secondsPerChunk * remaining),
    errors: JSON.parse(file.errorLog) as string[]
  });
}
