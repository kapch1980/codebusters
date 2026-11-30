import { CHALLENGE_BATCH } from '../config';
import { LEVELS, type CipherId, type Level, type Problem } from '../ciphers/types';

export interface LevelGroup {
  level: Level;
  items: { problem: Problem; index: number; solved: boolean }[]; // index = position in the full set
  open: number; // how many from the top of this level are playable
  solved: number;
  batch: number;
}

/**
 * Split a challenge set by level and work out how many puzzles are open.
 * Rule: the first `batch` are open; every `batch` solves at that level opens `batch` more.
 * (You can only solve open puzzles, so this means "clear the open ones to get the next batch".)
 */
export function challengeGroups(cipher: CipherId, problems: Problem[], solvedIds: string[], unlockAll: boolean): LevelGroup[] {
  const batch = CHALLENGE_BATCH[cipher] ?? CHALLENGE_BATCH.default;
  const done = new Set(solvedIds);
  return LEVELS.map((level) => {
    const items = problems.flatMap((problem, index) => (problem.level === level ? [{ problem, index, solved: done.has(problem.id) }] : []));
    const solved = items.filter((x) => x.solved).length;
    const open = unlockAll ? items.length : Math.min(items.length, batch * (1 + Math.floor(solved / batch)));
    return { level, items, open, solved, batch };
  }).filter((g) => g.items.length > 0);
}

/** Is this position in the full set playable right now? */
export const isOpen = (groups: LevelGroup[], index: number) =>
  groups.some((g) => g.items.slice(0, g.open).some((x) => x.index === index));
