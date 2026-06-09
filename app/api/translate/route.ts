import { NextResponse } from "next/server";
import { getFile, setFileStatus, updateFile } from "@/lib/db";
import { translateFile } from "@/lib/translator";

export const runtime = "nodejs";
export const maxDuration = 3600;

export async function POST(request: Request) {
  const body = await request.json() as { fileId?: string; action?: "start" | "resume" | "pause" };
  if (!body.fileId || !getFile(body.fileId)) return NextResponse.json({ error: "파일을 찾을 수 없습니다." }, { status: 404 });
  if (body.action === "pause") {
    setFileStatus(body.fileId, "paused");
    updateFile(body.fileId, { apiStatus: "일시정지 요청됨" });
    return NextResponse.json({ ok: true });
  }
  try {
    await translateFile(body.fileId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    updateFile(body.fileId, { status: "ready", apiStatus: "번역 작업 오류" });
    return NextResponse.json({ error: error instanceof Error ? error.message : "번역 작업에 실패했습니다." }, { status: 500 });
  }
}
