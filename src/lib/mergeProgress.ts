import type { Progress } from './progress';

const maxMap = (a: Record<string, number>, b: Record<string, number>) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
  return out;
};

/**
 * Combine progress from this device with progress saved in the cloud, keeping the best of both,
 * so logging in on a new device (or after playing logged-out) never loses anything.
 */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const later = a.streak.lastDay >= b.streak.lastDay ? a.streak : b.streak;
  const mocks = new Map([...a.mockTests, ...b.mockTests].map((m) => [m.date, m]));
  const bestBonus = Math.max(a.bestBonus, b.bestBonus);
  return {
    version: 1,
    solved: maxMap(a.solved, b.solved),
    stars: maxMap(a.stars, b.stars),
    solvedIds: [...new Set([...b.solvedIds, ...a.solvedIds])].slice(-2000),
    points: Math.max(a.points, b.points),
    bestBonus,
    bestBonusSeconds: bestBonus === a.bestBonus ? a.bestBonusSeconds ?? b.bestBonusSeconds : b.bestBonusSeconds,
    mockTests: [...mocks.values()].sort((x, y) => x.date.localeCompare(y.date)).slice(-50),
    streak: { ...later, best: Math.max(a.streak.best, b.streak.best) },
    badges: [...new Set([...a.badges, ...b.badges])],
    unlockAll: a.unlockAll || b.unlockAll,
    name: a.name || b.name,
    timeSec: Math.max(a.timeSec ?? 0, b.timeSec ?? 0),
    puzzleSec: maxMap(a.puzzleSec ?? {}, b.puzzleSec ?? {}),
    hints: Math.max(a.hints ?? 0, b.hints ?? 0),
  };
}
