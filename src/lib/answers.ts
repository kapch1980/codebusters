import { normalizeBacon } from '../ciphers/baconian';
import { checkCryptarithm, lettersIn } from '../ciphers/cryptarithm';
import type { Problem } from '../ciphers/types';
import { isLetter, lettersOnly } from './text';

/**
 * One answer shape for every cipher: a map of cell key → value.
 *  substitution: cipher letter → plain letter
 *  perLetter:    letter position → plain letter
 *  baconian:     group index → letter
 *  cryptarithm:  letter → digit
 */
export interface Answer {
  cells: Record<string, string>;
  helper?: 'A' | 'B'; // baconian: what the first symbol / first letter-half means
}

export const emptyAnswer = (): Answer => ({ cells: {} });

/** Cells the puzzle gives away (prefilled & locked). */
export function givenCells(p: Problem): Record<string, string> {
  if (p.kind === 'substitution') return { ...(p.given ?? {}) };
  if (p.kind === 'cryptarithm') return Object.fromEntries(Object.entries(p.givenDigits ?? {}).map(([k, v]) => [k, String(v)]));
  return {};
}

/** The correct value for every cell. */
export function expectedCells(p: Problem): Record<string, string> {
  const out: Record<string, string> = {};
  if (p.kind === 'choice') return { answer: String(p.options!.indexOf(p.plainText)) };
  if (p.kind === 'blank') return { answer: normBlank(p.plainText) };
  if (p.kind === 'cryptarithm') {
    for (const [k, v] of Object.entries(p.solution ?? {})) out[k] = String(v);
    return out;
  }
  const plain = lettersOnly(p.plainText);
  if (p.kind === 'baconian') {
    plain.split('').forEach((c, i) => (out[String(i)] = normalizeBacon(c)));
    return out;
  }
  const ct = lettersOnly(p.cipherText);
  for (let i = 0; i < ct.length; i++) {
    if (p.kind === 'substitution') out[ct[i]] = plain[i];
    else out[String(i)] = plain[i];
  }
  return out;
}

export const cellKeys = (p: Problem) => Object.keys(expectedCells(p));

const normBlank = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
const norm = (p: Problem, v: string | undefined) => {
  if (!v) return '';
  if (p.kind === 'blank') return normBlank(v);
  if (p.kind === 'choice') return v;
  return p.kind === 'baconian' ? normalizeBacon(v.toUpperCase()) : v.toUpperCase();
};

export function merged(p: Problem, a: Answer) {
  return { ...a.cells, ...givenCells(p) };
}

export function isComplete(p: Problem, a: Answer) {
  const cells = merged(p, a);
  return cellKeys(p).every((k) => cells[k]);
}

export function isCorrect(p: Problem, a: Answer): boolean {
  const cells = merged(p, a);
  if (p.kind === 'cryptarithm') {
    const digits = Object.fromEntries(lettersIn(p.equation!).map((l) => [l, cells[l] === undefined || cells[l] === '' ? undefined : Number(cells[l])]));
    return checkCryptarithm(p.equation!, digits);
  }
  const exp = expectedCells(p);
  return Object.keys(exp).every((k) => norm(p, cells[k]) === exp[k]);
}

/** Filled-in cells that are wrong (for red highlighting after "Check"). */
export function wrongCells(p: Problem, a: Answer): Set<string> {
  const exp = expectedCells(p);
  const cells = merged(p, a);
  const wrong = new Set<string>();
  if (p.kind === 'cryptarithm' && isCorrect(p, a)) return wrong;
  for (const [k, v] of Object.entries(cells)) if (v && k in exp && norm(p, v) !== exp[k]) wrong.add(k);
  return wrong;
}

/** Pick a cell to reveal: wrong ones first, then empty ones. */
export function cellToReveal(p: Problem, a: Answer): [string, string] | undefined {
  const exp = expectedCells(p);
  const cells = merged(p, a);
  const keys = Object.keys(exp);
  const wrong = keys.filter((k) => cells[k] && norm(p, cells[k]) !== exp[k]);
  const empty = keys.filter((k) => !cells[k]);
  const k = wrong[0] ?? empty[Math.floor(Math.random() * empty.length)];
  return k === undefined ? undefined : [k, exp[k]];
}

/** Fill in the full answer (give up). */
export const fullAnswer = (p: Problem): Answer => ({ cells: expectedCells(p) });

/** For substitution: which plain letters are used by more than one cipher letter (likely a mistake). */
export function duplicatePlain(a: Answer, given: Record<string, string>): Set<string> {
  const seen = new Map<string, number>();
  for (const v of Object.values({ ...a.cells, ...given })) if (v) seen.set(v, (seen.get(v) ?? 0) + 1);
  return new Set([...seen].filter(([, n]) => n > 1).map(([v]) => v));
}

export { isLetter };
