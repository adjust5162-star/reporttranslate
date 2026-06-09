"use client";

export function ErrorLog({ errors }: { errors: string[] }) {
  return (
    <section className="card p-6">
      <h2 className="mb-3 text-lg font-bold">오류 로그</h2>
      <div className="max-h-48 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-200">
        {errors.length ? errors.map((error, index) => <p className="mb-2" key={`${index}-${error}`}>{error}</p>) : <p className="text-slate-500">오류가 없습니다.</p>}
      </div>
    </section>
  );
}
