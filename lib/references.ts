const REFERENCE_HEADING = /^\s*(references|bibliography|works cited|literature cited)\s*$/im;

export function findReferencesStart(pages: string[]): { pageIndex: number; charIndex: number } | null {
  for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
    const match = REFERENCE_HEADING.exec(pages[pageIndex]);
    if (match?.index !== undefined) return { pageIndex, charIndex: match.index };
  }
  return null;
}
