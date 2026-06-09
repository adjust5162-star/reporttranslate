"use client";

import { useEffect, useState } from "react";
import { FileDropzone } from "@/components/FileDropzone";
import { ProgressPanel, type Progress } from "@/components/ProgressPanel";
import { ErrorLog } from "@/components/ErrorLog";
import { DownloadButton } from "@/components/DownloadButton";
import { Button } from "@/components/ui/button";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [fileId, setFileId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("academic-translator-file-id");
    if (saved) setFileId(saved);
  }, []);

  useEffect(() => {
    if (fileId) window.localStorage.setItem("academic-translator-file-id", fileId);
  }, [fileId]);

  async function loadProgress() {
    if (!fileId) return;
    const response = await fetch(`/api/progress?fileId=${encodeURIComponent(fileId)}`, { cache: "no-store" });
    if (response.ok) setProgress(await response.json());
  }

  useEffect(() => {
    if (!fileId) return;
    void loadProgress();
    const timer = setInterval(() => void loadProgress(), 1500);
    return () => clearInterval(timer);
  }, [fileId]);

  async function upload() {
    if (!file) return;
    setUploading(true);
    setMessage("PDF 텍스트를 추출하고 Chunk를 생성하는 중입니다.");
    const form = new FormData();
    form.append("file", file);
    try {
      const response = await fetch("/api/upload", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setFileId(data.fileId);
      setMessage(`업로드 완료: ${data.totalPages}페이지, ${data.totalChunks}개 Chunk`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "업로드에 실패했습니다.");
    } finally {
      setUploading(false);
    }
  }

  function run(action: "start" | "resume") {
    if (!fileId) return;
    setMessage(action === "resume" ? "번역을 이어서 시작합니다." : "번역을 시작합니다.");
    void fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId, action }) })
      .then(async (response) => { if (!response.ok) throw new Error((await response.json()).error); })
      .catch((error) => setMessage(error.message));
  }

  async function pause() {
    if (!fileId) return;
    await fetch("/api/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId, action: "pause" }) });
    setMessage("현재 API 요청이 끝난 뒤 일시정지합니다.");
    await loadProgress();
  }

  function retryFailed() {
    if (!fileId) return;
    setMessage("실패한 Chunk만 다시 시도합니다.");
    void fetch("/api/retry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId }) })
      .catch(() => setMessage("실패 Chunk 재시도 요청에 실패했습니다."));
  }

  const translating = progress?.status === "translating";
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-12">
      <header className="mb-8"><p className="mb-2 text-sm font-bold uppercase tracking-widest text-blue-700">Local-first PDF translation</p><h1 className="text-4xl font-black tracking-tight">Academic Paper Translator Lite</h1><p className="mt-3 text-slate-600">영어 논문 PDF를 업로드하면 한국어 PDF로 번역합니다.</p></header>
      <div className="grid gap-6">
        <section className="card p-6">
          <FileDropzone file={file} disabled={uploading || Boolean(fileId)} onFile={setFile} />
          <div className="mt-5 flex flex-wrap gap-3">
            <Button disabled={!file || uploading || Boolean(fileId)} onClick={() => void upload()}>{uploading ? "업로드 처리 중..." : "PDF 업로드"}</Button>
            <Button tone="primary" disabled={!fileId || translating || progress?.status === "completed"} onClick={() => run("start")}>번역 시작</Button>
            <Button tone="warning" disabled={!translating} onClick={() => void pause()}>일시정지</Button>
            <Button tone="secondary" disabled={!fileId || progress?.status === "completed"} onClick={() => run("resume")}>이어서 번역</Button>
            <Button tone="danger" disabled={!fileId || translating || !progress?.failedChunks} onClick={retryFailed}>실패한 Chunk만 재시도</Button>
            <DownloadButton fileId={fileId} enabled={progress?.status === "completed"} />
          </div>
          {message && <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">{message}</p>}
        </section>
        {progress && <ProgressPanel progress={progress} />}
        <ErrorLog errors={progress?.errors ?? []} />
      </div>
    </main>
  );
}
