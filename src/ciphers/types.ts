export type CipherId = 'atbash' | 'caesar' | 'baconian' | 'porta' | 'cryptarithm' | 'aristocrat';
export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS: Level[] = ['easy', 'medium', 'hard'];

/**
 * How the kid answers:
 *  - substitution: one box per cipher letter; filling one fills every copy of that letter
 *  - perLetter:    every position is independent (Porta)
 *  - baconian:     one box per 5-symbol group
 *  - cryptarithm:  pick a digit for each letter
 *  - choice:       multiple choice (plainText = the correct option)
 *  - blank:        fill in the blank (plainText = the answer)
 */
export type SolveKind = 'substitution' | 'perLetter' | 'baconian' | 'cryptarithm' | 'choice' | 'blank';

export interface Equation {
  operands: string[]; // e.g. ['SEND', 'MORE']
  op: '+' | '-';
  result: string; // e.g. 'MONEY'
}

export interface Problem {
  id: string;
  cipher: CipherId;
  level: Level;
  kind: SolveKind;
  title: string;
  prompt: string; // what to do, kid language
  cipherText: string; // displayed text (for cryptarithm: "SEND + MORE = MONEY")
  plainText: string; // expected answer, uppercase
  hint?: string; // shown on request or always (e.g. "Shift = 3")
  hintAlwaysShown?: boolean;
  given?: Record<string, string>; // substitution: cipher letter -> plain letter, prefilled & locked
  keyword?: string; // porta
  baconSymbols?: [string, string] | 'letters'; // display info for baconian
  equation?: Equation;
  solution?: Record<string, number>; // cryptarithm reference solution
  givenDigits?: Record<string, number>; // cryptarithm revealed letters
  options?: string[]; // choice
  explain?: string; // shown after answering a quiz question
  points: number;
  source: 'generated' | 'sheet';
}
