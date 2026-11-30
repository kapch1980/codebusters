import { describe, expect, it } from 'vitest';
import { baconCode, baconDecodeGroup, BACON_LETTERS } from './baconian';
import { checkCryptarithm, parseEquation, solveCryptarithm } from './cryptarithm';
import { generate } from './generate';
import { porta, portaTable } from './porta';
import { atbash, caesarDecode, caesarEncode } from './simple';
import { LEVELS, type CipherId } from './types';
import { lettersOnly } from '../lib/text';

describe('atbash & caesar', () => {
  it('atbash is its own inverse', () => {
    expect(atbash('HELLO, WORLD!')).toBe('SVOOL, DLIOW!');
    expect(atbash(atbash('CODEBUSTERS'))).toBe('CODEBUSTERS');
  });
  it('caesar round-trips', () => {
    expect(caesarEncode('XYZ', 3)).toBe('ABC');
    expect(caesarDecode(caesarEncode('MEET AT NOON', 17), 17)).toBe('MEET AT NOON');
  });
});

describe('baconian (24 letters)', () => {
  it('matches the standard table', () => {
    expect(BACON_LETTERS).toHaveLength(24);
    expect(baconCode('A')).toBe('AAAAA');
    expect(baconCode('B')).toBe('AAAAB');
    expect(baconCode('C')).toBe('AAABA');
    expect(baconCode('J')).toBe(baconCode('I'));
    expect(baconCode('V')).toBe(baconCode('U'));
    expect(baconCode('K')).toBe('ABAAB');
    expect(baconCode('Z')).toBe('BABBB');
    expect(baconDecodeGroup('BAABA')).toBe('T');
    expect(baconDecodeGroup('BAABB')).toBe('U');
  });
});

describe('porta', () => {
  it('matches standard rows', () => {
    const t = portaTable();
    expect(t[0]).toEqual({ keys: 'AB', row: 'NOPQRSTUVWXYZ' });
    expect(t[1]).toEqual({ keys: 'CD', row: 'ZNOPQRSTUVWXY' });
    expect(t[12]).toEqual({ keys: 'YZ', row: 'OPQRSTUVWXYZN' });
  });
  it('is reciprocal', () => {
    const c = porta('DEFEND THE EAST WALL', 'FORTIFY');
    expect(porta(c, 'FORTIFY')).toBe('DEFEND THE EAST WALL');
    expect(lettersOnly(c)).not.toContain('D'.repeat(3));
  });
});

describe('cryptarithm', () => {
  it('solves SEND + MORE = MONEY uniquely', () => {
    const eq = parseEquation('SEND + MORE = MONEY')!;
    const sols = solveCryptarithm(eq);
    expect(sols).toHaveLength(1);
    expect(sols[0]).toMatchObject({ S: 9, E: 5, N: 6, D: 7, M: 1, O: 0, R: 8, Y: 2 });
    expect(checkCryptarithm(eq, sols[0])).toBe(true);
    expect(checkCryptarithm(eq, { ...sols[0], Y: 3 })).toBe(false);
  });
  it('handles subtraction', () => {
    const eq = parseEquation('MONEY - MORE = SEND')!;
    expect(solveCryptarithm(eq)).toHaveLength(1);
  });
});

describe('generators', () => {
  const ciphers: CipherId[] = ['atbash', 'caesar', 'baconian', 'porta', 'cryptarithm', 'aristocrat'];
  for (const c of ciphers)
    for (const l of LEVELS)
      it(`${c}/${l} builds valid, reproducible problems`, () => {
        for (let seed = 1; seed <= 25; seed++) {
          const p = generate(c, l, seed);
          expect(generate(c, l, seed)).toEqual(p);
          if (p.kind === 'cryptarithm') {
            expect(checkCryptarithm(p.equation!, p.solution!)).toBe(true);
            expect(solveCryptarithm(p.equation!, {}, 2)).toHaveLength(1); // unique with NO clues
            expect(p.givenDigits).toEqual({});
          } else {
            expect(p.plainText.length).toBeGreaterThan(0);
          }
          if (c === 'aristocrat') {
            const ct = lettersOnly(p.cipherText), pt = lettersOnly(p.plainText);
            for (let i = 0; i < ct.length; i++) expect(ct[i]).not.toBe(pt[i]);
          }
        }
      });
});

import { generateQuiz } from './quiz';
import { expectedCells, isCorrect } from '../lib/answers';

describe('quiz questions', () => {
  const ciphers: CipherId[] = ['atbash', 'caesar', 'baconian', 'porta', 'cryptarithm', 'aristocrat'];
  for (const c of ciphers)
    it(`${c} quiz questions are well-formed`, () => {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuiz(c, seed);
        expect(q.prompt.length).toBeGreaterThan(5);
        if (q.kind === 'choice') {
          expect(q.options!.length).toBeGreaterThanOrEqual(3);
          expect(new Set(q.options).size).toBe(q.options!.length);
          expect(q.options).toContain(q.plainText);
        } else {
          expect(q.kind).toBe('blank');
          expect(q.plainText).toMatch(/^[A-Z0-9]+$/);
        }
        expect(isCorrect(q, { cells: expectedCells(q) })).toBe(true);
        expect(isCorrect(q, { cells: { answer: q.kind === 'choice' ? String((q.options!.indexOf(q.plainText) + 1) % q.options!.length) : 'NOPE' } })).toBe(false);
      }
    });
  it('blank answers ignore case and spaces', () => {
    const q = generateQuiz('caesar', 3);
    const typed = q.plainText.toLowerCase() + ' ';
    if (q.kind === 'blank') expect(isCorrect(q, { cells: { answer: typed } })).toBe(true);
  });
});

import { mergeProgress } from '../lib/mergeProgress';
import { emptyProgress } from '../lib/progress';

describe('mergeProgress (login on a new device)', () => {
  it('keeps the best of both sides and loses nothing', () => {
    const a = { ...emptyProgress(), solved: { 'atbash:easy': 3 }, points: 120, badges: ['first'], solvedIds: ['x'], streak: { lastDay: '2026-11-28', count: 2, best: 2 }, mockTests: [{ date: '1', score: 1, max: 2, bonus: 0 }] };
    const b = { ...emptyProgress(), solved: { 'atbash:easy': 1, 'caesar:easy': 2 }, points: 300, badges: ['ten'], solvedIds: ['y'], bestBonus: 50, streak: { lastDay: '2026-11-20', count: 5, best: 9 }, unlockAll: true, mockTests: [{ date: '2', score: 5, max: 9, bonus: 3 }] };
    const m = mergeProgress(a, b);
    expect(m.solved).toEqual({ 'atbash:easy': 3, 'caesar:easy': 2 });
    expect(m.points).toBe(300);
    expect(m.badges.sort()).toEqual(['first', 'ten']);
    expect(m.solvedIds.sort()).toEqual(['x', 'y']);
    expect(m.bestBonus).toBe(50);
    expect(m.streak).toEqual({ lastDay: '2026-11-28', count: 2, best: 9 });
    expect(m.unlockAll).toBe(true);
    expect(m.mockTests).toHaveLength(2);
  });
});
