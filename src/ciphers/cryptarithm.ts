import type { Equation } from './types';

/**
 * Count solutions of an addition/subtraction cryptarithm (up to `limit`),
 * with optional pre-assigned digits. Column-by-column backtracking: fast enough for 10 letters.
 */
export function solveCryptarithm(
  eq: Equation,
  fixed: Record<string, number> = {},
  limit = 2,
): Record<string, number>[] {
  // Turn subtraction A - B = C into C + B = A so we only solve additions.
  const addends = eq.op === '+' ? eq.operands : [eq.result, ...eq.operands.slice(1)];
  const sum = eq.op === '+' ? eq.result : eq.operands[0];
  const words = [...addends, sum];
  const leading = new Set(words.filter((w) => w.length > 1).map((w) => w[0]));
  const maxLen = Math.max(...words.map((w) => w.length));
  if (sum.length < Math.max(...addends.map((w) => w.length))) return [];

  const assign: Record<string, number> = { ...fixed };
  const used = new Set(Object.values(fixed));
  const out: Record<string, number>[] = [];
  const rev = (w: string) => w.split('').reverse();
  const addRev = addends.map(rev);
  const sumRev = rev(sum);

  const canUse = (letter: string, d: number) => !(d === 0 && leading.has(letter)) && !used.has(d);

  function column(col: number, carry: number): void {
    if (out.length >= limit) return;
    if (col === maxLen) {
      if (carry === 0) out.push({ ...assign });
      return;
    }
    const letters = addRev.map((w) => w[col]).filter(Boolean) as string[];
    assignLetters(letters, 0, col, carry, 0);
  }

  function assignLetters(letters: string[], i: number, col: number, carry: number, acc: number): void {
    if (out.length >= limit) return;
    if (i === letters.length) {
      const total = acc + carry;
      const digit = total % 10;
      const next = Math.floor(total / 10);
      const r = sumRev[col];
      if (r === undefined) return;
      if (r in assign) {
        if (assign[r] === digit) column(col + 1, next);
      } else if (canUse(r, digit)) {
        assign[r] = digit;
        used.add(digit);
        column(col + 1, next);
        used.delete(digit);
        delete assign[r];
      }
      return;
    }
    const L = letters[i];
    if (L in assign) return assignLetters(letters, i + 1, col, carry, acc + assign[L]);
    for (let d = 0; d <= 9; d++) {
      if (!canUse(L, d)) continue;
      assign[L] = d;
      used.add(d);
      assignLetters(letters, i + 1, col, carry, acc + d);
      used.delete(d);
      delete assign[L];
    }
  }

  column(0, 0);
  return out;
}

/** Check a kid's answer: every letter has a distinct digit, no leading zeros, and the math works. */
export function checkCryptarithm(eq: Equation, digits: Record<string, number | undefined>): boolean {
  const letters = lettersIn(eq);
  const vals = letters.map((l) => digits[l]);
  if (vals.some((v) => v === undefined || Number.isNaN(v))) return false;
  if (new Set(vals).size !== vals.length) return false;
  const num = (w: string) => {
    if (w.length > 1 && digits[w[0]] === 0) return NaN;
    return Number(w.split('').map((c) => digits[c]).join(''));
  };
  const [a, ...rest] = eq.operands.map(num);
  const lhs = eq.op === '+' ? rest.reduce((s, x) => s + x, a) : rest.reduce((s, x) => s - x, a);
  return lhs === num(eq.result);
}

export const lettersIn = (eq: Equation) => [...new Set([...eq.operands, eq.result].join('').split(''))].sort();

export function parseEquation(s: string): Equation | undefined {
  const m = s.toUpperCase().replace(/\s+/g, '').match(/^([A-Z]+)([+-])([A-Z]+)=([A-Z]+)$/);
  if (!m) return undefined;
  return { operands: [m[1], m[3]], op: m[2] as '+' | '-', result: m[4] };
}

export const formatEquation = (eq: Equation) => `${eq.operands.join(` ${eq.op} `)} = ${eq.result}`;

/** A true, kid-friendly first step. Subtraction is flipped into addition, which most kids find easier. */
export function cryptarithmHint(eq: Equation): string {
  const [a, b] = eq.operands;
  if (eq.op === '-')
    return `Flip it around: ${a} - ${b} = ${eq.result} is the same as ${eq.result} + ${b} = ${a}. Solve that addition instead, starting from the leftmost column.`;
  return 'Start with the leftmost column: if the answer is longer than the numbers being added, its first letter must be 1. Then look for a column like A + A = A.';
}
