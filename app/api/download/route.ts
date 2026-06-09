import { NextRequest, NextResponse } from "next/server";
import { getChunks, getFile } from "@/lib/db";
import { generatePdf } from "@/lib/pdfGenerate";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const fileId = request.nextUrl.searchParams.get("fileId");
  const file = fileId ? getFile(fileId) : undefined;
  if (!file) return NextResponse.json({ error: "파일을 찾을 수 없습니다." }, { status: 404 });
  if (file.status !== "completed") return NextResponse.json({ error: "모든 Chunk 번역 완료 후 다운로드할 수 있습니다." }, { status: 409 });
  try {
    const pdf = await generatePdf(file, getChunks(file.id));
    const encodedName = encodeURIComponent(file.outputName);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodedName}`
      }
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "PDF 생성에 실패했습니다." }, { status: 500 });
  }
}
