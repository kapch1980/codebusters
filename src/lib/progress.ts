import type { CipherId, Level } from '../ciphers/types';

/**
 * All saved progress. Today this lives only in the browser (localStorage), with no account and no
 * personal data. To add a login later, write another ProgressStore (e.g. Firebase/Supabase) and
 * swap it in `activeStore`. Nothing else in the app needs to change.
 */
export interface Progress {
  version: 1;
  solved: Record<string, number>; // `${cipher}:${level}` -> count
  stars: Record<string, number>; // `${cipher}:${level}` -> total stars
  solvedIds: string[]; // problem ids already counted (so re-solving doesn't farm points)
  points: number;
  bestBonus: number; // timed aristocrat
  bestBonusSeconds?: number;
  mockTests: { date: string; score: number; max: number; bonus: number }[];
  streak: { lastDay: string; count: number; best: number };
  badges: string[];
  unlockAll: boolean;
  name?: string; // optional nickname, stays on device
  timeSec: number; // active time on the site
  puzzleSec: Record<string, number>; // `${cipher}:${level}` -> seconds spent on puzzles
  hints: number; // hints shown + letters revealed
}

export interface ProgressStore {
  load(): Progress;
  save(p: Progress): void;
}

export const emptyProgress = (): Progress => ({
  version: 1,
  solved: {},
  stars: {},
  solvedIds: [],
  points: 0,
  bestBonus: 0,
  mockTests: [],
  streak: { lastDay: '', count: 0, best: 0 },
  badges: [],
  unlockAll: false,
  timeSec: 0,
  puzzleSec: {},
  hints: 0,
});

const KEY = 'codebusters-academy:v1';

export const localStore: ProgressStore = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...emptyProgress(), ...JSON.parse(raw) } : emptyProgress();
    } catch {
      return emptyProgress();
    }
  },
  save(p) {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      /* private mode / storage blocked: progress just won't persist */
    }
  },
};

export const activeStore: ProgressStore = localStore;

export const levelKey = (c: CipherId, l: Level) => `${c}:${l}`;
export const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD local

export function bumpStreak(p: Progress): Progress {
  const t = today();
  if (p.streak.lastDay === t) return p;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const count = p.streak.lastDay === y.toLocaleDateString('en-CA') ? p.streak.count + 1 : 1;
  return { ...p, streak: { lastDay: t, count, best: Math.max(p.streak.best, count) } };
}
