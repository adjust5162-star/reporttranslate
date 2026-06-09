"use client";

import { FileText, UploadCloud } from "lucide-react";
import { useDropzone } from "react-dropzone";

export function FileDropzone({ file, disabled, onFile }: { file: File | null; disabled: boolean; onFile: (file: File) => void }) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "application/pdf": [".pdf"] },
    multiple: false,
    disabled,
    onDropAccepted: ([accepted]) => onFile(accepted)
  });
  return (
    <div {...getRootProps()} className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition ${isDragActive ? "border-blue-600 bg-blue-50" : "border-slate-300 bg-slate-50 hover:border-blue-400"}`}>
      <input {...getInputProps()} />
      {file ? <FileText className="mx-auto mb-3 h-10 w-10 text-blue-600" /> : <UploadCloud className="mx-auto mb-3 h-10 w-10 text-slate-500" />}
      <p className="font-bold">{file ? file.name : "PDF를 여기에 끌어 놓으세요"}</p>
      <p className="mt-2 text-sm text-slate-500">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "또는 클릭하여 파일 선택 (최대 100MB)"}</p>
    </div>
  );
}
