import { NextResponse } from "next/server";
import { getFile } from "@/lib/db";
import { translateFile } from "@/lib/translator";

export const runtime = "nodejs";
export const maxDuration = 3600;

export async function POST(request: Request) {
  const { fileId } = await request.json() as { fileId?: string };
  if (!fileId || !getFile(fileId)) return NextResponse.json({ error: "파일을 찾을 수 없습니다." }, { status: 404 });
  await translateFile(fileId, true);
  return NextResponse.json({ ok: true });
}
