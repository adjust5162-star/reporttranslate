import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import type { ChunkRecord, FileRecord } from "./types";
import { sleep } from "./delay";

function fontPath(): string {
  return path.join(process.cwd(), "public", "fonts", "NotoSansKR-Regular.ttf");
}

async function render(file: FileRecord, chunks: ChunkRecord[]): Promise<Buffer> {
  const font = fontPath();
  if (!fs.existsSync(font)) throw new Error("NotoSansKR-Regular.ttf 폰트가 public/fonts에 없습니다.");
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margins: { top: 50, bottom: 50, left: 55, right: 55 }, info: { Title: file.outputName } });
    const buffers: Buffer[] = [];
    doc.on("data", (value) => buffers.push(value));
    doc.on("end", () => resolve(Buffer.concat(buffers)));
    doc.on("error", reject);
    doc.registerFont("NotoSansKR", font).font("NotoSansKR").fontSize(10);
    let currentPage = 0;
    for (const chunk of chunks) {
      if (chunk.pageNumber !== currentPage) {
        if (currentPage !== 0) doc.addPage();
        currentPage = chunk.pageNumber;
        doc.fontSize(8).fillColor("#666666").text(`Page ${currentPage}`, { align: "right" });
        doc.moveDown(0.5).fontSize(10).fillColor("#111111");
      }
      doc.text(chunk.translatedText ?? chunk.originalText, { lineGap: 3, paragraphGap: 8, align: "left" });
    }
    doc.end();
  });
}

export async function generatePdf(file: FileRecord, chunks: ChunkRecord[]): Promise<Buffer> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await render(file, chunks);
    } catch (error) {
      lastError = error;
      if (attempt < 2) await sleep(1000 * (attempt + 1));
    }
  }
  throw lastError;
}
