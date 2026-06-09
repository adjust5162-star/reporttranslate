export async function extractPdfPages(buffer: Buffer): Promise<string[]> {
  // Keep pdfjs-dist external in next.config.js so its adjacent worker module remains resolvable.
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const document = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    let text = "";
    let lastY: number | null = null;
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = item.transform[5];
      if (lastY !== null && Math.abs(lastY - y) > 4) text += "\n";
      else if (text && !text.endsWith("\n")) text += " ";
      text += item.str;
      lastY = y;
    }
    pages.push(text.trim());
  }
  return pages;
}
