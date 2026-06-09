export interface TextChunk {
  pageNumber: number;
  chunkIndex: number;
  text: string;
  isReference: boolean;
}

function splitOversized(text: string, target: number, max: number): string[] {
  const result: string[] = [];
  let remaining = text.trim();
  while (remaining.length > max) {
    let cut = remaining.lastIndexOf(". ", max);
    if (cut < target * 0.6) cut = remaining.lastIndexOf(" ", max);
    if (cut < target * 0.6) cut = max;
    result.push(remaining.slice(0, cut + (remaining[cut] === "." ? 1 : 0)).trim());
    remaining = remaining.slice(cut + (remaining[cut] === "." ? 1 : 0)).trim();
  }
  if (remaining) result.push(remaining);
  return result;
}

export function chunkPages(
  pages: string[],
  referencesStart: { pageIndex: number; charIndex: number } | null,
  target = Number(process.env.CHUNK_SIZE ?? 1800)
): TextChunk[] {
  const min = Math.min(1500, target);
  const max = Math.max(2000, target);
  const chunks: TextChunk[] = [];
  let chunkIndex = 0;

  for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
    const page = pages[pageIndex].replace(/\r/g, "").trim();
    const referenceIndex =
      referencesStart && pageIndex === referencesStart.pageIndex ? referencesStart.charIndex : -1;
    const parts =
      referenceIndex >= 0
        ? [
            { text: page.slice(0, referenceIndex), isReference: false },
            { text: page.slice(referenceIndex), isReference: true }
          ]
        : [{ text: page, isReference: Boolean(referencesStart && pageIndex > referencesStart.pageIndex) }];

    for (const part of parts) {
      const paragraphs = part.text.split(/\n\s*\n+/).map((value) => value.replace(/\s+/g, " ").trim()).filter(Boolean);
      let current = "";
      for (const paragraph of paragraphs.flatMap((value) => splitOversized(value, min, max))) {
        if (current && current.length + paragraph.length + 2 > max) {
          chunks.push({ pageNumber: pageIndex + 1, chunkIndex: chunkIndex++, text: current, isReference: part.isReference });
          current = "";
        }
        current = current ? `${current}\n\n${paragraph}` : paragraph;
        if (current.length >= target) {
          chunks.push({ pageNumber: pageIndex + 1, chunkIndex: chunkIndex++, text: current, isReference: part.isReference });
          current = "";
        }
      }
      if (current) chunks.push({ pageNumber: pageIndex + 1, chunkIndex: chunkIndex++, text: current, isReference: part.isReference });
    }
  }
  return chunks;
}
