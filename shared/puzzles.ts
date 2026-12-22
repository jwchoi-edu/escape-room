/** Metadata helpers shared by the Vite client and the Node.js server.
 * Puzzle files are discovered automatically from src/puzzles/Puzzle*.tsx.
 */
export interface PuzzleMeta {
  id: string;
  title: string;
  fileName: string;
}

/** Sorts Puzzle2 before Puzzle10 while ignoring filename casing. */
export function comparePuzzleFileNames(a: string, b: string): number {
  return a.localeCompare(b, "en", { numeric: true, sensitivity: "base" });
}

/**
 * Converts a component filename into a stable ID.
 * Puzzle001.tsx       -> puzzle-001
 * PuzzleFirstRoom.tsx -> puzzle-first-room
 */
export function puzzleIdFromFilename(fileName: string): string {
  const baseName = fileName.replace(/\.tsx$/i, "");
  if (!/^Puzzle.+$/i.test(baseName)) {
    throw new Error(`문제 파일 이름은 Puzzle로 시작해야 합니다: ${fileName}`);
  }

  const suffix = baseName.slice("Puzzle".length);
  if (/^\d+$/.test(suffix)) return `puzzle-${suffix}`;

  const slug = suffix
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

  if (!slug) throw new Error(`문제 ID를 만들 수 없는 파일 이름입니다: ${fileName}`);
  return `puzzle-${slug}`;
}

/** Fallback title; a component can override it with `export const puzzleTitle`. */
export function puzzleTitleFromFilename(fileName: string): string {
  const baseName = fileName.replace(/\.tsx$/i, "");
  const suffix = baseName.slice("Puzzle".length);
  if (/^\d+$/.test(suffix)) return `Puzzle ${suffix}`;

  return suffix
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .trim() || baseName;
}
