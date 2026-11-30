export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const isLetter = (c: string) => c >= 'A' && c <= 'Z';
export const lettersOnly = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '');
export const letterCount = (s: string) => lettersOnly(s).length;
export const idx = (c: string) => c.charCodeAt(0) - 65;
export const chr = (i: number) => String.fromCharCode(65 + (((i % 26) + 26) % 26));

/** Count of each letter A–Z in a string. */
export function frequencies(s: string): Record<string, number> {
  const f: Record<string, number> = {};
  for (const c of ALPHABET) f[c] = 0;
  for (const c of lettersOnly(s)) f[c]++;
  return f;
}

/** Apply a letter→letter function to letters, keep spaces/punctuation. */
export const mapLetters = (s: string, fn: (c: string, letterIndex: number) => string) => {
  let n = 0;
  return s
    .toUpperCase()
    .split('')
    .map((c) => (isLetter(c) ? fn(c, n++) : c))
    .join('');
};
