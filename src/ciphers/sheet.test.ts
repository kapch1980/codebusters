/**
 * Every bundled challenge must have a correct, checkable answer.
 * These checks decode each puzzle independently (not with the code that built it).
 */
import { describe, expect, it } from 'vitest';
import { rowsToProblems } from '../lib/sheets';
import { parseCsv } from '../lib/csv';
import { lettersOnly } from '../lib/text';
import { isComplete, isCorrect, type Answer } from '../lib/answers';
import { solveCryptarithm } from './cryptarithm';
import type { CipherId, Problem } from './types';

import Atbash from '../../sheet-template/Atbash.csv?raw';
import Caesar from '../../sheet-template/Caesar.csv?raw';
import Baconian from '../../sheet-template/Baconian.csv?raw';
import Porta from '../../sheet-template/Porta.csv?raw';
import Aristocrat from '../../sheet-template/Aristocrat.csv?raw';
import Cryptarithm from '../../sheet-template/Cryptarithm.csv?raw';

const TABS: [CipherId, string][] = [
  ['atbash', Atbash], ['caesar', Caesar], ['baconian', Baconian],
  ['porta', Porta], ['aristocrat', Aristocrat], ['cryptarithm', Cryptarithm],
];

const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const shiftBy = (s: string, n: number) => s.replace(/[A-Z]/g, (c) => A[(A.indexOf(c) + n + 260) % 26]);
const flip = (s: string) => s.replace(/[A-Z]/g, (c) => A[25 - A.indexOf(c)]);

/** Porta by its textbook table (key pairs AB, CD, …): independent of src/ciphers/porta.ts. */
function portaDecode(ct: string, keyword: string) {
  let n = 0;
  return ct.replace(/[A-Z]/g, (c) => {
    const k = Math.floor(A.indexOf(keyword[n++ % keyword.length]) / 2);
    const i = A.indexOf(c);
    return i < 13 ? A[13 + ((i - k + 13) % 13)] : A[(i - 13 + k) % 13];
  });
}

const BACON = 'ABCDEFGHIKLMNOPQRSTUWXYZ';
function baconDecode(ct: string, toAB: (ch: string) => string) {
  const ab = [...ct].filter((ch) => ch.trim()).map(toAB).join('');
  expect(ab).toMatch(/^[AB]*$/);
  expect(ab.length % 5).toBe(0);
  return (ab.match(/.{5}/g) ?? []).map((g) => BACON[parseInt(g.replace(/A/g, '0').replace(/B/g, '1'), 2)]).join('');
}

function checkCryptarithm(p: Problem) {
  const eq = p.equation!;
  expect(solveCryptarithm(eq, {}, 3)).toHaveLength(1); // exactly one answer, with no clues (like the real test)
  expect(Object.keys(p.givenDigits ?? {})).toHaveLength(0);
  const sol = p.solution!;
  const num = (w: string) => Number([...w].map((c) => sol[c]).join(''));
  const words = [...eq.operands, eq.result];
  for (const w of words) if (w.length > 1) expect(sol[w[0]]).not.toBe(0); // no leading zeros
  expect(new Set(Object.values(sol)).size).toBe(Object.keys(sol).length); // different letters, different digits
  const [a, b] = eq.operands.map(num);
  if (eq.op === '-') expect(a - b).toBeGreaterThan(0); // no negative answers
  expect(eq.op === '+' ? a + b : a - b).toBe(num(eq.result));
}

for (const [cipher, csv] of TABS) {
  describe(`${cipher} challenge set`, () => {
    const rows = parseCsv(csv);
    const probs = rowsToProblems(cipher, csv);

    it('loads every row: 100 puzzles, 34 easy, 33 medium, 33 hard', () => {
      expect(probs).toHaveLength(rows.length);
      expect(probs).toHaveLength(100);
      expect(probs.map((p) => p.level).join()).toBe(rows.map((r) => r.level).join()); // nothing skipped or reordered
      for (const [lvl, n] of [['easy', 34], ['medium', 33], ['hard', 33]] as const) expect(probs.filter((p) => p.level === lvl)).toHaveLength(n);
      if (cipher === 'cryptarithm')
        for (const lvl of ['easy', 'medium', 'hard']) expect(probs.filter((p) => p.level === lvl && p.equation!.op === '-').length).toBeGreaterThanOrEqual(10);
    });

    it('has no duplicate puzzles', () => {
      expect(new Set(probs.map((p) => p.id)).size).toBe(probs.length);
      expect(new Set(probs.map((p) => p.cipherText)).size).toBe(probs.length);
    });

    probs.forEach((p, i) => {
      const row = rows[i];
      it(`#${i + 1} (${p.level}) decodes to its answer: ${p.cipherText.slice(0, 40)}`, () => {
        switch (cipher) {
          case 'atbash':
            expect(flip(p.cipherText)).toBe(p.plainText);
            break;
          case 'caesar': {
            const shift = Number(row.key);
            expect(shift).toBeGreaterThanOrEqual(1);
            expect(shift).toBeLessThanOrEqual(25);
            expect(shiftBy(p.cipherText, -shift)).toBe(p.plainText);
            if (p.level === 'hard') expect(p.prompt).not.toContain(String(shift)); // hard = find the shift yourself
            if (p.hint?.includes('THE')) expect(p.plainText).toMatch(/\bTHE\b/);
            break;
          }
          case 'porta':
            expect(portaDecode(p.cipherText, p.keyword!)).toBe(p.plainText);
            // Porta always swaps halves: A–M ↔ N–Z.
            [...lettersOnly(p.plainText)].forEach((c, j) => expect(c < 'N').not.toBe(lettersOnly(p.cipherText)[j] < 'N'));
            break;
          case 'baconian': {
            const sym = p.baconSymbols!;
            const toAB = sym === 'letters' ? (ch: string) => (ch < 'N' ? 'A' : 'B') : (ch: string) => (ch === sym[0] ? 'A' : ch === sym[1] ? 'B' : '?');
            if (sym !== 'letters') expect(sym[0]).not.toBe(sym[1]);
            expect(baconDecode(p.cipherText, toAB)).toBe(p.plainText);
            expect(p.plainText).toBe(lettersOnly(row.plaintext).replace(/J/g, 'I').replace(/V/g, 'U'));
            break;
          }
          case 'aristocrat': {
            expect(p.plainText.length).toBe(p.cipherText.length);
            const c2p: Record<string, string> = {}, p2c: Record<string, string> = {};
            [...p.cipherText].forEach((c, j) => {
              const pl = p.plainText[j];
              if (!/[A-Z]/.test(c)) { expect(c).toBe(pl); return; }
              expect(c).not.toBe(pl); // no letter stands for itself
              expect(c2p[c] ?? pl).toBe(pl); // one cipher letter = one plain letter
              expect(p2c[pl] ?? c).toBe(c); // and the other way round
              c2p[c] = pl; p2c[pl] = c;
            });
            for (const [c, pl] of Object.entries(p.given ?? {})) expect(c2p[c]).toBe(pl); // give-aways are true
            if (row.key) expect(Object.keys(p.given ?? {})).toHaveLength(lettersOnly(row.key).length);
            break;
          }
          case 'cryptarithm':
            checkCryptarithm(p);
            if (p.equation!.op === '-') expect(p.hint).toMatch(/same as/);
            break;
        }
      });
    });

    it('typing each right answer into the app is marked correct (and one wrong cell is not)', () => {
      for (const p of probs) {
        const plain = lettersOnly(p.plainText), ct = lettersOnly(p.cipherText);
        const cells: Record<string, string> = {};
        if (p.kind === 'cryptarithm') for (const [k, v] of Object.entries(p.solution!)) cells[k] = String(v);
        else if (p.kind === 'substitution') [...ct].forEach((c, i) => (cells[c] = plain[i]));
        else [...plain].forEach((c, i) => (cells[String(i)] = c));
        const right: Answer = { cells };
        expect(isComplete(p, right), p.cipherText).toBe(true);
        expect(isCorrect(p, right), p.cipherText).toBe(true);
        const k = Object.keys(cells).find((key) => !(p.given ?? {})[key] && !(p.givenDigits ?? {})[key])!;
        const wrong = p.kind === 'cryptarithm' ? String((Number(cells[k]) + 1) % 10) : cells[k] === 'E' ? 'T' : 'E';
        expect(isCorrect(p, { cells: { ...cells, [k]: wrong } }), p.cipherText).toBe(false);
      }
    });

    it('hints tell the truth', () => {
      for (const p of probs) {
        const h = p.hint ?? '';
        if (/every letter of the alphabet/i.test(h)) expect(new Set(lettersOnly(p.plainText)).size).toBe(26);
        const words = p.plainText.split(' ');
        for (const [, w] of h.matchAll(/\b([A-Z]{2,})\b/g)) if (/Look for|Try/.test(h)) expect(words).toContain(w); // "Look for THE" → THE is there
        if (/one-letter words/i.test(h)) expect(words.some((w) => w.length === 1)).toBe(true);
      }
    });

    it('gets longer as levels get harder', () => {
      const avg = (lvl: string) => {
        const ps = probs.filter((p) => p.level === lvl);
        return ps.reduce((s, p) => s + lettersOnly(p.plainText).length, 0) / ps.length;
      };
      if (cipher !== 'cryptarithm') {
        expect(avg('easy')).toBeLessThan(avg('medium'));
        expect(avg('medium')).toBeLessThan(avg('hard'));
      }
    });
  });
}
