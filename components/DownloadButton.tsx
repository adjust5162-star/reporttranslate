"use client";

import { Download } from "lucide-react";

export function DownloadButton({ fileId, enabled }: { fileId: string | null; enabled: boolean }) {
  return (
    <a href={enabled && fileId ? `/api/download?fileId=${encodeURIComponent(fileId)}` : undefined}
      className={`button inline-flex items-center gap-2 bg-emerald-600 text-white ${enabled ? "" : "pointer-events-none opacity-40"}`}>
      <Download className="h-4 w-4" /> 한국어 PDF 다운로드
    </a>
  );
}
