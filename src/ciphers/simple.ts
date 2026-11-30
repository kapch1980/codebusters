import { chr, idx, mapLetters } from '../lib/text';

export const atbash = (s: string) => mapLetters(s, (c) => chr(25 - idx(c)));
export const caesarEncode = (s: string, shift: number) => mapLetters(s, (c) => chr(idx(c) + shift));
export const caesarDecode = (s: string, shift: number) => caesarEncode(s, -shift);

/** Apply a substitution alphabet (plain letter -> cipher letter). */
export const substitute = (s: string, map: Record<string, string>) => mapLetters(s, (c) => map[c] ?? c);
