import type { CipherId } from '../ciphers/types';
import { CIPHERS } from '../data/catalog';
import type { Progress } from './progress';

export interface Badge {
  id: string;
  emoji: string;
  name: string;
  how: string;
  earned: (p: Progress) => boolean;
}

const totalSolved = (p: Progress) => Object.values(p.solved).reduce((a, b) => a + b, 0);
const solvedCipher = (p: Progress, c: CipherId) =>
  (p.solved[`${c}:easy`] ?? 0) + (p.solved[`${c}:medium`] ?? 0) + (p.solved[`${c}:hard`] ?? 0);

export const BADGES: Badge[] = [
  { id: 'first', emoji: '🔓', name: 'First Crack', how: 'Solve your first cipher', earned: (p) => totalSolved(p) >= 1 },
  { id: 'ten', emoji: '🔟', name: 'Ten Down', how: 'Solve 10 ciphers', earned: (p) => totalSolved(p) >= 10 },
  { id: 'fifty', emoji: '🕵️', name: 'Codebuster', how: 'Solve 50 ciphers', earned: (p) => totalSolved(p) >= 50 },
  { id: 'explorer', emoji: '🗺️', name: 'Explorer', how: 'Solve at least one of every cipher type', earned: (p) => CIPHERS.every((c) => solvedCipher(p, c.id) > 0) },
  ...CIPHERS.map<Badge>((c) => ({
    id: `${c.id}-master`,
    emoji: c.emoji,
    name: `${c.name} Master`,
    how: `Solve 3 Hard ${c.name} puzzles`,
    earned: (p) => (p.solved[`${c.id}:hard`] ?? 0) >= 3,
  })),
  { id: 'streak3', emoji: '🔥', name: 'On Fire', how: 'Practice 3 days in a row', earned: (p) => p.streak.best >= 3 },
  { id: 'streak7', emoji: '🌟', name: 'Super Streak', how: 'Practice 7 days in a row', earned: (p) => p.streak.best >= 7 },
  { id: 'clock', emoji: '⏱️', name: 'Beat the Clock', how: 'Solve the timed Aristocrat in under 10 minutes', earned: (p) => p.bestBonus > 0 },
  { id: 'lightning', emoji: '⚡', name: 'Lightning Brain', how: 'Earn 60+ bonus points (under 5 minutes!)', earned: (p) => p.bestBonus >= 60 },
  { id: 'mock', emoji: '📝', name: 'Test Ready', how: 'Finish a full mock test', earned: (p) => p.mockTests.length > 0 },
  { id: 'pts500', emoji: '💰', name: 'Point Collector', how: 'Earn 500 points', earned: (p) => p.points >= 500 },
  { id: 'pts3000', emoji: '🏆', name: 'Champion', how: 'Earn 3,000 points', earned: (p) => p.points >= 3000 },
];

/** Returns updated progress plus any badges just earned. */
export function awardBadges(p: Progress): { progress: Progress; fresh: Badge[] } {
  const fresh = BADGES.filter((b) => !p.badges.includes(b.id) && b.earned(p));
  if (!fresh.length) return { progress: p, fresh };
  return { progress: { ...p, badges: [...p.badges, ...fresh.map((b) => b.id)] }, fresh };
}
