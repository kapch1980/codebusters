import { makeRng } from '../lib/rng';
import { lettersOnly } from '../lib/text';
import { HALF_A, HALF_B, baconEncode, normalizeBacon } from './baconian';
import { formatEquation, parseEquation, solveCryptarithm } from './cryptarithm';
import { POINTS, derangement } from './generate';
import { porta } from './porta';
import { atbash, caesarEncode, substitute } from './simple';
import type { CipherId, Level, Problem } from './types';

const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** Parse "Q=E X=T" / "M=1" style key lists. */
const pairs = (s: string) =>
  Object.fromEntries(
    (s.toUpperCase().match(/[A-Z]\s*=\s*[A-Z0-9]/g) ?? []).map((m) => m.split(/\s*=\s*/) as [string, string]),
  );

/** Turn one sheet row into a Problem. Returns undefined (skips) for rows that don't make sense. */
export function problemFromRow(cipher: CipherId, row: Record<string, string>, i: number): Problem | undefined {
  const level = (['easy', 'medium', 'hard'].includes(row.level?.toLowerCase()) ? row.level.toLowerCase() : 'medium') as Level;
  const plain = (row.plaintext ?? '').toUpperCase();
  const ct = (row.ciphertext ?? '').toUpperCase();
  const key = row.key ?? '';
  const base = {
    id: `sheet-${cipher}-${hash(cipher + plain + ct + key)}`,
    cipher,
    level,
    points: Number(row.points) || POINTS[cipher][level],
    source: 'sheet' as const,
    title: `Challenge #${i + 1}`,
    hint: row.hint || undefined,
  };
  if (cipher !== 'cryptarithm' && !lettersOnly(plain)) return undefined;

  switch (cipher) {
    case 'atbash':
      return { ...base, kind: 'substitution', prompt: 'Flip the alphabet to decode.', cipherText: ct || atbash(plain), plainText: plain };
    case 'caesar': {
      const shift = Number(key);
      if (!ct && !Number.isFinite(shift)) return undefined;
      const showShift = Number.isFinite(shift) && key !== '' && level !== 'hard';
      return {
        ...base,
        kind: 'substitution',
        prompt: showShift ? `Shift back ${shift} to decode.` : 'Find the secret shift and decode!',
        cipherText: ct || caesarEncode(plain, shift),
        plainText: plain,
        hint: base.hint ?? (showShift ? `Shift = ${shift}` : 'Try THE for a 3-letter word.'),
        hintAlwaysShown: showShift,
      };
    }
    case 'baconian': {
      const groups = baconEncode(plain);
      const answer = lettersOnly(plain).split('').map(normalizeBacon).join('');
      const k = key.trim();
      if (k.toLowerCase() === 'letters') {
        const rng = makeRng(hash(plain));
        const pickL = (set: string) => set[Math.floor(rng() * set.length)];
        return {
          ...base,
          kind: 'baconian',
          prompt: 'Some letters mean A, the rest mean B.',
          cipherText: ct || groups.map((g) => g.split('').map((c) => pickL(c === 'A' ? HALF_A : HALF_B)).join('')).join(' '),
          plainText: answer,
          baconSymbols: 'letters',
          hint: base.hint ?? 'Letters A–M mean A, letters N–Z mean B.',
        };
      }
      const sym = [...k];
      const [s0, s1] = sym.length === 2 ? sym : ['A', 'B'];
      return {
        ...base,
        kind: 'baconian',
        prompt: 'Split into groups of 5 and look each one up.',
        cipherText: ct || groups.map((g) => g.replace(/A/g, s0).replace(/B/g, s1)).join(' '),
        plainText: answer,
        baconSymbols: [s0, s1],
        hint: base.hint ?? `${s0} = A, ${s1} = B`,
      };
    }
    case 'porta': {
      const kw = lettersOnly(key);
      if (!kw) return undefined;
      return { ...base, kind: 'perLetter', prompt: `Keyword: ${kw}`, cipherText: ct || porta(plain, kw), plainText: plain, keyword: kw };
    }
    case 'aristocrat': {
      const map = derangement(makeRng(hash(plain)));
      const given = pairs(key);
      return {
        ...base,
        kind: 'substitution',
        prompt: 'Every letter is swapped for a different letter.',
        cipherText: ct || substitute(plain, map),
        plainText: plain,
        given: Object.keys(given).length ? given : undefined,
        hint: base.hint ?? 'Look for one-letter words (A or I) and THE.',
      };
    }
    case 'cryptarithm': {
      const eq = parseEquation(ct || plain);
      if (!eq) return undefined;
      const givenDigits = Object.fromEntries(Object.entries(pairs(key)).map(([k, v]) => [k, Number(v)]));
      const sol = solveCryptarithm(eq, givenDigits, 1)[0];
      if (!sol) return undefined;
      return {
        ...base,
        kind: 'cryptarithm',
        prompt: 'Each letter is a different digit. Make the math work!',
        cipherText: formatEquation(eq),
        plainText: Object.entries(sol).sort().map(([k, v]) => `${k}=${v}`).join(' '),
        equation: eq,
        solution: sol,
        givenDigits,
      };
    }
  }
}
