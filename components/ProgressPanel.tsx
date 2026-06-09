"use client";

export interface Progress {
  status: string;
  apiStatus: string;
  currentModel: string | null;
  totalPages: number;
  currentPage: number;
  currentChunk: number;
  totalChunks: number;
  completedChunks: number;
  failedChunks: number;
  percent: number;
  estimatedSeconds: number;
  errors: string[];
}

function eta(seconds: number) {
  if (!seconds) return "계산 중";
  const minutes = Math.ceil(seconds / 60);
  return minutes < 60 ? `약 ${minutes}분` : `약 ${Math.floor(minutes / 60)}시간 ${minutes % 60}분`;
}

export function ProgressPanel({ progress }: { progress: Progress }) {
  const rows = [
    ["현재 상태", progress.apiStatus],
    ["현재 페이지", `${progress.currentPage} / ${progress.totalPages}`],
    ["현재 Chunk", `${progress.currentChunk} / ${progress.totalChunks}`],
    ["완료 Chunk", String(progress.completedChunks)],
    ["실패 Chunk", String(progress.failedChunks)],
    ["현재 모델", progress.currentModel ?? "-"],
    ["예상 남은 시간", eta(progress.estimatedSeconds)]
  ];
  return (
    <section className="card p-6">
      <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">번역 진행률</h2><strong className="text-blue-700">{progress.percent}%</strong></div>
      <div className="mb-5 h-3 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress.percent}%` }} /></div>
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => <div key={label} className="rounded-lg bg-slate-50 p-3"><span className="text-slate-500">{label}</span><p className="mt-1 break-all font-semibold">{value}</p></div>)}
      </div>
    </section>
  );
}
