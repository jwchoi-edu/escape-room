import type { PuzzleComponent } from "./types";
import {
  comparePuzzleFileNames,
  puzzleIdFromFilename,
  puzzleTitleFromFilename,
  type PuzzleMeta,
} from "../../shared/puzzles";

interface PuzzleModule {
  default: PuzzleComponent;
  /** Optional human-readable title shown in the admin dashboard. */
  puzzleTitle?: string;
}

export interface PuzzleDefinition extends PuzzleMeta {
  Component: PuzzleComponent;
}

// Vite discovers every file that starts with Puzzle and ends in .tsx.
// Adding a new puzzle file requires no manual import or registry edit.
const puzzleModules = import.meta.glob<PuzzleModule>("./Puzzle*.tsx", {
  eager: true,
});

const puzzleFiles = Object.keys(puzzleModules).sort((a, b) =>
  comparePuzzleFileNames(a.split("/").pop() ?? a, b.split("/").pop() ?? b),
);

export const puzzleRegistry: PuzzleDefinition[] = puzzleFiles.map((modulePath) => {
  const fileName = modulePath.split("/").pop() ?? modulePath;
  const module = puzzleModules[modulePath];

  if (!module?.default) {
    throw new Error(`${fileName} 파일에 default React 컴포넌트가 없습니다.`);
  }

  return {
    id: puzzleIdFromFilename(fileName),
    title: module.puzzleTitle?.trim() || puzzleTitleFromFilename(fileName),
    fileName,
    Component: module.default,
  };
});

const duplicateIds = puzzleRegistry
  .map((puzzle) => puzzle.id)
  .filter((id, index, all) => all.indexOf(id) !== index);

if (duplicateIds.length > 0) {
  throw new Error(`중복된 문제 ID가 있습니다: ${[...new Set(duplicateIds)].join(", ")}`);
}

if (puzzleRegistry.length === 0) {
  throw new Error("src/puzzles/ 디렉터리에 Puzzle*.tsx 파일이 없습니다.");
}

export function getPuzzle(id: string) {
  return puzzleRegistry.find((puzzle) => puzzle.id === id);
}
