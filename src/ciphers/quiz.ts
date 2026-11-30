import { WORDS } from '../data/quotes';
import { makeRng, pick, randInt, shuffle, type Rng } from '../lib/rng';
import { ALPHABET, chr, idx } from '../lib/text';
import { BACON_LETTERS, baconCode } from './baconian';
import { derangement } from './generate';
import { portaLetter } from './porta';
import { atbash, caesarDecode, caesarEncode, substitute } from './simple';
import type { CipherId, Problem } from './types';

/**
 * Multiple-choice and fill-in-the-blank questions, like the short questions on the real test.
 * A mix of fact questions and generated ones (so there's always a fresh one).
 */
type Q = { kind: 'choice'; q: string; answer: string; wrong: string[]; explain?: string } | { kind: 'blank'; q: string; answer: string; explain?: string };
type Maker = (rng: Rng) => Q;

const fact = (q: string, answer: string, wrong: string[], explain?: string): Maker => () => ({ kind: 'choice', q, answer, wrong, explain });
const letterNot = (rng: Rng, ...not: string[]) => {
  for (;;) { const c = pick(rng, ALPHABET.split('')); if (!not.includes(c)) return c; }
};
const words = (rng: Rng, len?: number) => shuffle(rng, WORDS.filter((w) => !len || w.length === len));

const MAKERS: Record<CipherId, Maker[]> = {
  atbash: [
    (rng) => { const L = letterNot(rng, 'M', 'N'); return { kind: 'blank', q: `In Atbash, what letter does ${L} become?`, answer: atbash(L), explain: `${L} is letter #${idx(L) + 1}, so it swaps with letter #${26 - idx(L)} counting from the end.` }; },
    (rng) => {
      const w = words(rng).find((x) => x.length >= 4)!;
      const alt = [caesarEncode(w, 1), w.split('').reverse().join(''), atbash(w).slice(0, -1) + chr(idx(atbash(w).slice(-1)) + 1)];
      return { kind: 'choice', q: `Which is “${w}” written in Atbash?`, answer: atbash(w), wrong: alt };
    },
    (rng) => { const w = words(rng).find((x) => x.length <= 5)!; return { kind: 'blank', q: `Decode this Atbash word: ${atbash(w)}`, answer: w }; },
    fact('Atbash was first used with which alphabet?', 'Hebrew', ['Greek', 'Chinese', 'Morse code'], 'Atbash comes from the Hebrew letters Aleph-Tav-Bet-Shin.'),
    fact('To DECODE an Atbash message you…', 'do exactly the same thing as encoding', ['shift every letter back by 3', 'need a secret keyword', 'read the message backwards'], 'Atbash is its own reverse: A↔Z both ways.'),
    fact('In Atbash, which pair of letters swap with each other?', 'M and N', ['A and B', 'M and Z', 'N and Z'], 'M is 13th from the start and N is 13th from the end.'),
  ],
  caesar: [
    (rng) => { const k = randInt(rng, 1, 6); const L = pick(rng, ALPHABET.split('')); return { kind: 'blank', q: `With a Caesar shift of ${k}, what does ${L} become?`, answer: caesarEncode(L, k), explain: `Count ${k} letters forward from ${L} (wrap from Z back to A).` }; },
    (rng) => { const k = randInt(rng, 2, 12); return { kind: 'blank', q: `In a Caesar cipher, A becomes ${chr(k)}. What is the shift? (type a number)`, answer: String(k), explain: `A→${chr(k)} is ${k} steps forward.` }; },
    (rng) => {
      const k = randInt(rng, 3, 20);
      const ws = words(rng, 4);
      const real = ws[0];
      const enc = caesarEncode(real, k);
      return { kind: 'choice', q: `Decode “${enc}” (shift ${k}).`, answer: real, wrong: [caesarDecode(enc, k - 1), caesarDecode(enc, k + 1), atbash(enc)] };
    },
    fact('How many different useful Caesar shifts are there?', '25', ['26', '13', '10'], 'A shift of 26 (or 0) gives back the original message.'),
    fact('Who used this cipher to send secret army messages?', 'Julius Caesar', ['King Arthur', 'Napoleon', 'Cleopatra']),
    fact('A Caesar message has the 3-letter word “WKH”. What is it probably?', 'THE (shift 3)', ['AND (shift 3)', 'CAT (shift 4)', 'YOU (shift 2)'], 'W−3 = T, K−3 = H, H−3 = E.'),
  ],
  baconian: [
    (rng) => { const L = pick(rng, BACON_LETTERS.filter((c) => c !== 'I' && c !== 'U')); return { kind: 'blank', q: `Decode the Baconian group ${baconCode(L)}`, answer: L, explain: `Treat A as 0 and B as 1: ${baconCode(L)} = ${BACON_LETTERS.indexOf(L)}, the ${BACON_LETTERS.indexOf(L) + 1}th letter of the 24-letter alphabet.` }; },
    (rng) => {
      const L = pick(rng, BACON_LETTERS.filter((c) => c !== 'I' && c !== 'U'));
      const others = shuffle(rng, BACON_LETTERS.filter((c) => c !== L)).slice(0, 3).map(baconCode);
      return { kind: 'choice', q: `Which group stands for the letter ${L}?`, answer: baconCode(L), wrong: others };
    },
    (rng) => { const w = pick(rng, ['HAM', 'EGG', 'SPY', 'CAT', 'DOG', 'FOX']); return { kind: 'blank', q: `Decode: ${w.split('').map(baconCode).join(' ')}`, answer: w }; },
    fact('How many letters are in the Baconian alphabet used on the test?', '24', ['26', '25', '32'], 'I/J share a code and U/V share a code.'),
    fact('Which letters share a code in the 24-letter Baconian alphabet?', 'I/J and U/V', ['A/B and Y/Z', 'Q/K and X/Z', 'M/N and O/P']),
    fact('How many A/B symbols make one Baconian letter?', '5', ['4', '6', '8']),
    fact('Who invented the Baconian cipher?', 'Francis Bacon', ['Kevin Bacon', 'Julius Caesar', 'Ada Lovelace']),
  ],
  porta: [
    (rng) => { const k = pick(rng, ALPHABET.split('')); const L = pick(rng, ALPHABET.split('')); return { kind: 'blank', q: `Porta with key letter ${k}: what does ${L} become?`, answer: portaLetter(L, k), explain: `Use row ${chr(Math.floor(idx(k) / 2) * 2)}${chr(Math.floor(idx(k) / 2) * 2 + 1)} of the Porta table.` }; },
    (rng) => {
      const k = Math.floor(randInt(rng, 0, 25) / 2) * 2;
      const [a, b] = rng() < 0.5 ? [chr(k), chr(k + 1)] : [chr(k + 1), chr(k)];
      const wrong = shuffle(rng, ALPHABET.split('').filter((c) => c !== a && c !== b)).slice(0, 3);
      return { kind: 'choice', q: `Key letter ${a} uses the same Porta row as which letter?`, answer: b, wrong, explain: 'Rows go in pairs: AB, CD, EF, …, YZ.' };
    },
    fact('How many different alphabets (rows) does Porta use?', '13', ['26', '12', '24']),
    fact('Porta is “reciprocal”. That means…', 'encoding and decoding are the same steps', ['you read it backwards', 'it has no keyword', 'every letter becomes itself']),
    fact('In Porta, a plain letter from A–M always becomes…', 'a letter from N–Z', ['a letter from A–M', 'the same letter', 'a number']),
    fact('Who invented the Porta cipher?', 'Giovanni Battista della Porta', ['Francis Bacon', 'Julius Caesar', 'Leonardo da Vinci']),
  ],
  cryptarithm: [
    (rng) => { const a = randInt(rng, 1, 4); return { kind: 'blank', q: `A + A = B, and A = ${a}. What digit is B?`, answer: String(a * 2) }; },
    (rng) => { const a = randInt(rng, 5, 9); return { kind: 'blank', q: `A + A = BC (a two-digit answer), and A = ${a}. What digit is C?`, answer: String((a * 2) % 10), explain: `${a} + ${a} = ${a * 2}, so B = 1 and C = ${(a * 2) % 10}.` }; },
    fact('When you add two numbers, what is the biggest carry into the next column?', '1', ['2', '9', '10'], 'Even 9 + 9 + 1 = 19 only carries 1.'),
    fact('In a cryptarithm, a number can never start with…', '0', ['1', '9', 'a vowel']),
    fact('In AB + CD = EFG, what digit must E be?', '1', ['0', '2', '9'], 'Two 2-digit numbers add up to at most 198, so the hundreds digit is 1.'),
    fact('If A + B = A (in the ones column, no carry in), what is B?', '0', ['1', '5', 'A'], 'Adding nothing leaves A the same.'),
    fact('In SEND + MORE = MONEY, what digit is M?', '1', ['0', '9', '5']),
  ],
  aristocrat: [
    (rng) => {
      const aba = shuffle(rng, ['DID', 'MOM', 'DAD', 'POP', 'EYE', 'WOW', 'NUN', 'TOT']);
      const map = derangement(rng);
      const others = shuffle(rng, ['THE', 'AND', 'YOU', 'CAT', 'SUN', 'FOR', 'BIG', 'RED']).slice(0, 3);
      return { kind: 'choice', q: `The cipher word “${substitute(aba[0], map)}” could be which word?`, answer: aba[0], wrong: others, explain: 'The 1st and 3rd cipher letters match, so the plain word must too (pattern ABA).' };
    },
    (rng) => { const s = randInt(rng, 6, 54) * 10; return { kind: 'blank', q: `You solve the timed Aristocrat in ${s} seconds. How many bonus points? (Bonus = (600 − seconds) ÷ 5)`, answer: String((600 - s) / 5) }; },
    fact('What is the most common letter in English?', 'E', ['A', 'T', 'S']),
    fact('A one-letter word in an Aristocrat is most likely…', 'A or I', ['E or T', 'O or U', 'S or Y']),
    fact('In an Aristocrat, can a letter stand for itself?', 'No, never', ['Yes, always', 'Only vowels', 'Only on hard puzzles']),
    fact('What is the most common 3-letter word in English?', 'THE', ['AND', 'YOU', 'CAT']),
    fact('After how many minutes does the timed Aristocrat stop earning bonus points?', '10', ['5', '15', '40']),
  ],
};

export function generateQuiz(cipher: CipherId, seed: number): Problem {
  const rng = makeRng(seed);
  const q = pick(rng, MAKERS[cipher])(rng);
  const base = {
    id: `quiz-${cipher}-${seed}`,
    cipher,
    level: 'easy' as const,
    source: 'generated' as const,
    prompt: q.q,
    cipherText: '',
    plainText: q.answer,
    explain: q.explain,
  };
  if (q.kind === 'choice') {
    const options = shuffle(rng, [...new Set([q.answer, ...q.wrong.filter((w) => w !== q.answer)])]);
    return { ...base, kind: 'choice', title: 'Multiple choice', options, points: 10 };
  }
  return { ...base, kind: 'blank', title: 'Fill in the blank', points: 15 };
}

export const quizCount = (c: CipherId) => MAKERS[c].length;
