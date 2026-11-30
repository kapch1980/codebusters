import { describe, expect, it } from 'vitest';
import { challengeGroups, isOpen } from './challengeUnlock';
import type { Level, Problem } from '../ciphers/types';

const set = (n: Record<Level, number>) =>
  (['easy', 'medium', 'hard'] as Level[]).flatMap((level) => Array.from({ length: n[level] }, (_, i) => ({ id: `${level}${i}`, level }) as Problem));
const probs = set({ easy: 34, medium: 33, hard: 33 });
const ids = (level: Level, n: number) => Array.from({ length: n }, (_, i) => `${level}${i}`);

describe('challenge batches', () => {
  it('opens 10 per level to start (15 for cryptarithm)', () => {
    expect(challengeGroups('atbash', probs, [], false).map((g) => g.open)).toEqual([10, 10, 10]);
    expect(challengeGroups('cryptarithm', probs, [], false).map((g) => g.open)).toEqual([15, 15, 15]);
  });
  it('opens the next batch only after the open ones are all solved', () => {
    expect(challengeGroups('caesar', probs, ids('easy', 9), false)[0].open).toBe(10);
    expect(challengeGroups('caesar', probs, ids('easy', 10), false)[0].open).toBe(20);
    expect(challengeGroups('caesar', probs, ids('easy', 30), false)[0].open).toBe(34); // last batch is the 4 left over
  });
  it('levels unlock on their own', () => {
    const g = challengeGroups('porta', probs, ids('easy', 10), false);
    expect(g.map((x) => x.open)).toEqual([20, 10, 10]);
  });
  it('?unlock=all opens everything', () => {
    expect(challengeGroups('porta', probs, [], true).map((g) => g.open)).toEqual([34, 33, 33]);
  });
  it('isOpen maps back to positions in the full set', () => {
    const g = challengeGroups('atbash', probs, [], false);
    expect(isOpen(g, 0)).toBe(true);
    expect(isOpen(g, 9)).toBe(true);
    expect(isOpen(g, 10)).toBe(false);
    expect(isOpen(g, 34)).toBe(true); // first medium
    expect(isOpen(g, 44)).toBe(false);
  });
});
