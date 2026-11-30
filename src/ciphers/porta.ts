import { chr, idx, isLetter, lettersOnly } from '../lib/text';

/**
 * Porta: 13 reciprocal alphabets chosen by key letter pairs AB, CD, ... YZ.
 * Key pair k (0..12): plaintext A–M (i) -> N–Z at 13 + ((i - k) mod 13), and the reverse for N–Z.
 * Encoding and decoding are the same operation.
 */
export function portaLetter(c: string, keyLetter: string): string {
  const k = Math.floor(idx(keyLetter) / 2);
  const i = idx(c);
  if (i < 13) return chr(13 + ((((i - k) % 13) + 13) % 13));
  return chr((((i - 13 + k) % 13) + 13) % 13);
}

export function porta(text: string, keyword: string): string {
  const key = lettersOnly(keyword);
  let n = 0;
  return text
    .toUpperCase()
    .split('')
    .map((c) => (isLetter(c) ? portaLetter(c, key[n++ % key.length]) : c))
    .join('');
}

/** Rows for the reference table: [pair label, bottom row of N–Z letters under A–M]. */
export function portaTable(): { keys: string; row: string }[] {
  const rows = [];
  for (let k = 0; k < 13; k++) {
    const keyLetter = chr(k * 2);
    let row = '';
    for (let i = 0; i < 13; i++) row += portaLetter(chr(i), keyLetter);
    rows.push({ keys: `${chr(k * 2)}${chr(k * 2 + 1)}`, row });
  }
  return rows;
}
