import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { chunkPages } from "@/lib/chunker";
import { createFile, insertChunk } from "@/lib/db";
import { sha256 } from "@/lib/hash";
import { extractPdfPages } from "@/lib/pdfExtract";
import { findReferencesStart } from "@/lib/references";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File) || file.type !== "application/pdf") {
      return NextResponse.json({ error: "PDF 파일을 선택하세요." }, { status: 400 });
    }
    if (file.size > 100 * 1024 * 1024) {
      return NextResponse.json({ error: "PDF 파일은 100MB 이하만 업로드할 수 있습니다." }, { status: 400 });
    }
    const pages = await extractPdfPages(Buffer.from(await file.arrayBuffer()));
    if (!pages.some((page) => page.trim().length > 30)) {
      throw new Error("PDF에서 텍스트를 추출할 수 없습니다. 스캔본 PDF라면 OCR이 필요합니다.");
    }
    const chunks = chunkPages(pages, findReferencesStart(pages));
    const fileId = randomUUID();
    const baseName = file.name.replace(/\.pdf$/i, "").replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_");
    createFile({
      id: fileId,
      originalName: file.name,
      outputName: `${baseName}_translated_ko.pdf`,
      status: "ready",
      totalPages: pages.length
    });
    for (const chunk of chunks) {
      insertChunk({
        fileId,
        pageNumber: chunk.pageNumber,
        chunkIndex: chunk.chunkIndex,
        originalText: chunk.text,
        hash: sha256(chunk.text),
        status: chunk.isReference ? "skipped" : "pending",
        isReference: chunk.isReference ? 1 : 0
      });
    }
    return NextResponse.json({ fileId, totalPages: pages.length, totalChunks: chunks.length });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "PDF 업로드 처리에 실패했습니다." }, { status: 500 });
  }
}
