import { QUOTES, WORDS, quotesByLength, topicOf } from '../data/quotes';
import { makeRng, pick, randInt, shuffle, type Rng } from '../lib/rng';
import { ALPHABET, frequencies, lettersOnly } from '../lib/text';
import { HALF_A, HALF_B, baconEncode, normalizeBacon } from './baconian';
import { cryptarithmHint, formatEquation, solveCryptarithm } from './cryptarithm';
import { porta } from './porta';
import { atbash, caesarEncode, substitute } from './simple';
import type { CipherId, Equation, Level, Problem } from './types';

/** Point values follow the 2027 rules doc ranges: easy = low end, hard = high end. */
export const POINTS: Record<CipherId, Record<Level, number>> = {
  atbash: { easy: 10, medium: 15, hard: 20 },
  caesar: { easy: 30, medium: 35, hard: 40 },
  baconian: { easy: 20, medium: 30, hard: 40 },
  porta: { easy: 50, medium: 60, hard: 70 },
  cryptarithm: { easy: 70, medium: 80, hard: 90 },
  aristocrat: { easy: 80, medium: 90, hard: 100 },
};

const LENGTHS: Record<Level, [number, number]> = { easy: [8, 24], medium: [25, 45], hard: [46, 90] };

function quoteFor(rng: Rng, level: Level, range = LENGTHS[level]): string {
  const pool = quotesByLength(range[0], range[1]);
  return pick(rng, pool.length ? pool : QUOTES);
}

/** Random alphabet where no letter maps to itself. */
export function derangement(rng: Rng): Record<string, string> {
  for (;;) {
    const s = shuffle(rng, ALPHABET.split(''));
    if (s.every((c, i) => c !== ALPHABET[i])) {
      return Object.fromEntries(ALPHABET.split('').map((c, i) => [c, s[i]]));
    }
  }
}

/** Reveal `count` cipher→plain pairs, choosing from letters that actually appear. */
function revealSome(rng: Rng, plain: string, map: Record<string, string>, count: number) {
  const present = [...new Set(lettersOnly(plain).split(''))];
  const chosen = shuffle(rng, present).slice(0, count);
  return Object.fromEntries(chosen.map((p) => [map[p], p]));
}

const base = (cipher: CipherId, level: Level, seed: number) => ({
  id: `${cipher}-${level}-${seed}`,
  cipher,
  level,
  points: POINTS[cipher][level],
  source: 'generated' as const,
});

export function generate(cipher: CipherId, level: Level, seed: number): Problem {
  const rng = makeRng(seed);
  switch (cipher) {
    case 'atbash': {
      const plain = level === 'easy' ? pick(rng, [...WORDS, ...quotesByLength(8, 16)]) : quoteFor(rng, level);
      const map = Object.fromEntries(ALPHABET.split('').map((c) => [c, atbash(c)]));
      return {
        ...base(cipher, level, seed),
        kind: 'substitution',
        title: 'Atbash',
        prompt: 'Flip the alphabet! A↔Z, B↔Y, C↔X… Decode the message.',
        cipherText: atbash(plain),
        plainText: plain,
        given: level === 'easy' ? revealSome(rng, plain, map, 2) : undefined,
        hint: level === 'hard' ? 'Write A–M on top and Z–N underneath to make your own flip table.' : 'Use the flip table: A↔Z, B↔Y, C↔X…',
      };
    }
    case 'caesar': {
      const shift = level === 'easy' ? randInt(rng, 1, 5) : randInt(rng, 3, 23);
      const plain = quoteFor(rng, level, level === 'hard' ? [25, 60] : undefined);
      return {
        ...base(cipher, level, seed),
        kind: 'substitution',
        title: 'Caesar',
        prompt:
          level === 'hard'
            ? 'Every letter was shifted the same amount, but the shift is secret. Find it and decode!'
            : `Every letter was shifted ${shift} places forward. Shift back ${shift} to decode.`,
        cipherText: caesarEncode(plain, shift),
        plainText: plain,
        hint:
          level === 'hard'
            ? 'Look for a 3-letter word that might be THE, or a 1-letter word that must be A or I.'
            : `Shift = ${shift}. Example: ${caesarEncode('A', shift)} → A`,
        hintAlwaysShown: level !== 'hard',
      };
    }
    case 'baconian': {
      const plain =
        level === 'easy' ? pick(rng, WORDS.filter((w) => w.length <= 5)) : quoteFor(rng, level, level === 'medium' ? [6, 12] : [10, 18]);
      const groups = baconEncode(plain);
      const answer = lettersOnly(plain).split('').map(normalizeBacon).join('');
      if (level === 'easy') {
        return {
          ...base(cipher, level, seed),
          kind: 'baconian',
          title: 'Baconian',
          prompt: 'Each group of 5 A/B letters is one letter. Look it up in the Bacon table!',
          cipherText: groups.join(' '),
          plainText: answer,
          baconSymbols: ['A', 'B'],
          hint: 'AAAAA = A, AAAAB = B, AAABA = C… I/J share a code, and so do U/V.',
        };
      }
      if (level === 'medium') {
        const pair = pick(rng, [['●', '○'], ['▲', '▼'], ['+', '−'], ['★', '☆'], ['X', 'O']] as [string, string][]);
        const [s0, s1] = rng() < 0.5 ? pair : [pair[1], pair[0]];
        return {
          ...base(cipher, level, seed),
          kind: 'baconian',
          title: 'Baconian (symbols)',
          prompt: `Two symbols hide the A's and B's. Figure out which is which, then decode.`,
          cipherText: groups.map((g) => g.replace(/A/g, s0).replace(/B/g, s1)).join(' '),
          plainText: answer,
          baconSymbols: [s0, s1],
          hint: `${s0} means A and ${s1} means B.`,
        };
      }
      const swap = rng() < 0.5;
      const [setA, setB] = swap ? [HALF_B, HALF_A] : [HALF_A, HALF_B];
      return {
        ...base(cipher, level, seed),
        kind: 'baconian',
        title: 'Baconian (letter disguise)',
        prompt: 'The A/B pattern is hidden in ordinary letters. Some letters mean A, the rest mean B.',
        cipherText: groups
          .map((g) => g.split('').map((c) => pick(rng, (c === 'A' ? setA : setB).split(''))).join(''))
          .join(' '),
        plainText: answer,
        baconSymbols: 'letters',
        hint: swap ? 'Letters N–Z mean A, letters A–M mean B.' : 'Letters A–M mean A, letters N–Z mean B.',
      };
    }
    case 'porta': {
      const keys = {
        easy: ['CAT', 'DOG', 'SUN', 'KEY', 'OWL', 'SPY'],
        medium: ['CODE', 'STAR', 'MOON', 'FROG', 'ROBOT', 'TIGER', 'MAGIC'],
        hard: ['SECRET', 'PUZZLE', 'PLANET', 'ROCKET', 'DRAGON', 'JUNGLE', 'CASTLE'],
      }[level];
      const keyword = pick(rng, keys);
      const plain = quoteFor(rng, level, level === 'easy' ? [8, 20] : level === 'medium' ? [18, 35] : [30, 60]);
      if (level === 'hard') {
        // Like the 2027 sample: spaces removed, plus a hint word the message contains.
        const crib = pick(rng, plain.split(/[^A-Z]+/).filter((w) => w.length >= 5).concat(plain.split(/[^A-Z]+/).filter((w) => w.length === 4)).slice(0, 6));
        return {
          ...base(cipher, level, seed),
          kind: 'perLetter',
          title: 'Porta (no spaces)',
          prompt: `Keyword: ${keyword}. The spaces have been removed. Decode every letter, then find where the words start and end.`,
          cipherText: porta(lettersOnly(plain), keyword),
          plainText: plain,
          keyword,
          hint: `The message contains the word “${crib}”.`,
          hintAlwaysShown: true,
        };
      }
      return {
        ...base(cipher, level, seed),
        kind: 'perLetter',
        title: 'Porta',
        prompt: `The keyword is ${keyword}. Write it over the message, then use the Porta table row for each key letter.`,
        cipherText: porta(plain, keyword),
        plainText: plain,
        keyword,
        hint: 'Find the key letter’s row in the Porta table. Letters swap between the top and bottom rows.',
        hintAlwaysShown: false,
      };
    }
    case 'aristocrat': {
      const plain = quoteFor(rng, level, level === 'easy' ? [18, 32] : level === 'medium' ? [28, 50] : [45, 90]);
      const map = derangement(rng);
      const reveal = level === 'easy' ? Math.ceil(new Set(lettersOnly(plain)).size * 0.4) : 0; // medium gets a topic hint instead
      return {
        ...base(cipher, level, seed),
        kind: 'substitution',
        title: 'Aristocrat',
        prompt:
          level === 'hard'
            ? 'No hints! Every letter is swapped for a different letter. Use letter counts and short words.'
            : `Solve this Aristocrat about ${topicOf(plain)}. Every letter is swapped for a different letter${level === 'easy' ? ', and some are filled in to get you started' : ''}.`,
        cipherText: substitute(plain, map),
        plainText: plain,
        given: reveal ? revealSome(rng, plain, map, reveal) : undefined,
        hint: 'E, T, A, O are the most common letters. One-letter words are A or I. Try THE for 3-letter words.',
      };
    }
    case 'cryptarithm':
      return generateCryptarithm(level, seed, rng);
  }
}

function generateCryptarithm(level: Level, seed: number, rng: Rng): Problem {
  // Like the real test: NO digits are given away, so only keep puzzles with exactly one answer.
  // (~1% of random puzzles qualify; the solver checks thousands per second.)
  const digitsFor = { easy: 2, medium: 3, hard: 4 }[level];
  // Decide up front, so retries don't quietly favour the (more common) unique additions.
  // Medium and hard mix in take-away puzzles (2-digit ones never have exactly one answer, so easy stays +).
  const wantSubtract = level !== 'easy' && rng() < 0.4;
  for (let attempt = 0; attempt < 30000; attempt++) {
    const subtract = wantSubtract && attempt < 20000; // fall back to addition if no unique one turns up
    const lo = 10 ** (digitsFor - 1);
    const hi = 10 ** digitsFor - 1;
    let a = randInt(rng, lo, hi);
    // Like the 2027 sample (FLY + FLY = BUZ), sometimes add a word to itself.
    let b = !subtract && level !== 'hard' && rng() < 0.4 ? a : randInt(rng, lo, hi);
    if (subtract && b > a) [a, b] = [b, a];
    const c = subtract ? a - b : a + b;
    if (subtract && c < lo) continue; // keep result the same width so it looks tidy
    const letters = shuffle(rng, ALPHABET.split('')).slice(0, 10);
    const enc = (n: number) => String(n).split('').map((d) => letters[Number(d)]).join('');
    const eq: Equation = { operands: [enc(a), enc(b)], op: subtract ? '-' : '+', result: enc(c) };
    if (solveCryptarithm(eq, {}, 2).length !== 1) continue;
    const solution: Record<string, number> = {};
    for (const n of [a, b, c]) for (const d of String(n)) solution[letters[Number(d)]] = Number(d);
    return {
      ...base('cryptarithm', level, seed),
      kind: 'cryptarithm',
      title: 'Cryptarithm',
      prompt: 'Each letter is a different digit (0–9). Find the digit for every letter so the math works. There is exactly one answer!',
      cipherText: formatEquation(eq),
      plainText: Object.entries(solution).sort().map(([k, v]) => `${k}=${v}`).join(' '),
      equation: eq,
      solution,
      givenDigits: {},
      hint: cryptarithmHint(eq),
    };
  }
  throw new Error('Could not build cryptarithm');
}

/** Quick letter-frequency helper re-exported for UI. */
export { frequencies };
