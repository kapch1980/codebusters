import { ALPHABET, lettersOnly } from '../lib/text';

/** The original 24-letter Baconian alphabet: I/J share a code, U/V share a code. */
export const BACON_LETTERS = 'ABCDEFGHIKLMNOPQRSTUWXYZ'.split('');
// 24 entries: A B C D E F G H I(=J) K L M N O P Q R S T U(=V) W X Y Z

export const normalizeBacon = (c: string) => (c === 'J' ? 'I' : c === 'V' ? 'U' : c);

export function baconCode(letter: string): string {
  const i = BACON_LETTERS.indexOf(normalizeBacon(letter));
  return i.toString(2).padStart(5, '0').replace(/0/g, 'A').replace(/1/g, 'B');
}

export function baconDecodeGroup(group: string): string | undefined {
  if (!/^[AB]{5}$/.test(group)) return undefined;
  const i = parseInt(group.replace(/A/g, '0').replace(/B/g, '1'), 2);
  return BACON_LETTERS[i];
}

/** Plaintext -> array of 5-char A/B groups. */
export const baconEncode = (s: string) => lettersOnly(s).split('').map(baconCode);

/** Table for the reference sheet. */
export const baconTable = () =>
  BACON_LETTERS.map((c) => ({ letter: c === 'I' ? 'I/J' : c === 'U' ? 'U/V' : c, code: baconCode(c) }));

/** Letters A–M stand for "A", N–Z stand for "B" (one common Codebusters disguise). */
export const HALF_A = ALPHABET.slice(0, 13);
export const HALF_B = ALPHABET.slice(13);
