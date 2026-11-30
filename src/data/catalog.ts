import type { CipherId } from '../ciphers/types';

export interface Video {
  id: string; // YouTube video ID; replace freely
  title: string;
  channel: string;
}

export interface CipherInfo {
  id: CipherId;
  name: string;
  emoji: string;
  color: string; // accent
  tagline: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  points: string; // from rules doc
  what: string;
  steps: string[];
  example: { plain: string; cipher: string; note: string };
  tips: string[];
  videos: Video[];
}

/** Ordered easiest → hardest: this is the learning path. */
export const CIPHERS: CipherInfo[] = [
  {
    id: 'atbash',
    name: 'Atbash',
    emoji: '🪞',
    color: '#22b07d',
    tagline: 'The mirror alphabet',
    difficulty: 1,
    points: '10–20 pts',
    what: 'Atbash flips the alphabet like a mirror. A becomes Z, B becomes Y, C becomes X, and so on. To decode, you just flip again!',
    steps: [
      'Write A to M in a row.',
      'Underneath, write Z down to N.',
      'Each letter swaps with the one above or below it.',
      'Decode by swapping every letter in the message.',
    ],
    example: { plain: 'HELLO', cipher: 'SVOOL', note: 'H↔S, E↔V, L↔O, O↔L' },
    tips: ['Atbash is the same both ways, so encoding and decoding are identical.', 'You will get the flip table on the test reference sheet, but knowing it by heart makes you faster!'],
    videos: [
      { id: '2twccOlUnQE', title: 'Cryptography: The Atbash Cipher', channel: "Zach's Math Zone" },
      { id: 'dr5Y5uaacps', title: 'Codebusters Lesson Two – Atbash Cipher', channel: 'Your SciOly Coach' },
    ],
  },
  {
    id: 'caesar',
    name: 'Caesar',
    emoji: '🏛️',
    color: '#f2a516',
    tagline: 'Shift every letter',
    difficulty: 1,
    points: '30–40 pts',
    what: 'Julius Caesar hid messages by sliding every letter forward the same number of places. With a shift of 3, A→D, B→E… and X wraps around to A.',
    steps: [
      'Find the shift (it might be given).',
      'Move each cipher letter BACKWARD by the shift.',
      'Wrap around: going back 1 from A gives Z.',
      'No shift given? Guess using short words like THE, AND, or A.',
    ],
    example: { plain: 'CAT', cipher: 'FDW', note: 'Shift 3: C→F, A→D, T→W' },
    tips: ['There are only 25 possible shifts, so you can try them all!', 'Use the shift wheel below to see the matching alphabets.'],
    videos: [
      { id: 'sMOZf4GN3oc', title: 'The Caesar cipher', channel: 'Khan Academy' },
      { id: 'tvZ5O3RJfCQ', title: 'Cryptography: The Caesar Cipher', channel: "Zach's Math Zone" },
    ],
  },
  {
    id: 'baconian',
    name: 'Baconian',
    emoji: '🥓',
    color: '#e8606a',
    tagline: 'Secret A/B patterns',
    difficulty: 2,
    points: '20–40 pts',
    what: 'Francis Bacon invented a code using only two symbols. Each letter becomes a group of five A’s and B’s. A = AAAAA, B = AAAAB, C = AAABA… It’s like binary!',
    steps: [
      'Split the message into groups of 5.',
      'If symbols are used, decide which one means A and which means B.',
      'Look up each group in the Bacon table.',
      'Remember: I and J share a code, and so do U and V (24 letters).',
    ],
    example: { plain: 'HI', cipher: 'AABBB ABAAA', note: 'H = AABBB, I = ABAAA' },
    tips: ['A is 0 and B is 1 in binary: AABBB = 00111 = 7, the 8th letter (H).', 'In disguised versions, look for a split like A–M vs N–Z letters.'],
    videos: [
      { id: 'ga_zcVxh2Fg', title: 'Baconian Ciphers: A Codebusters Step-by-Step Guide', channel: 'DramaClubDad' },
      { id: 'ctA38iXUpYg', title: 'Cryptography #3 – Bacon Cipher', channel: 'Technocamps' },
    ],
  },
  {
    id: 'porta',
    name: 'Porta',
    emoji: '🚪',
    color: '#4f7cff',
    tagline: 'A keyword picks the alphabet',
    difficulty: 3,
    points: '50–70 pts',
    what: 'Porta uses a keyword. Write the keyword over and over above the message. Each key letter picks a row in the Porta table, and the letter swaps with its partner in that row.',
    steps: [
      'Write the keyword repeatedly above the cipher letters.',
      'Find the row for each key letter (rows are pairs: AB, CD, EF…).',
      'Find the cipher letter in that row and swap it with the letter above/below.',
      'Porta is reciprocal: encoding and decoding work the same way.',
    ],
    example: { plain: 'CAT', cipher: 'XYF', note: 'Keyword KEY: C uses row KL → X, A uses row EF → Y, T uses row YZ → F' },
    tips: ['Letters A–M always turn into N–Z and vice versa, which is a great way to check your work.', 'Key letters come in pairs: A and B use the same row.'],
    videos: [
      { id: 'XjlblVwO9vo', title: 'Porta Ciphers: A Codebusters Step-by-Step Guide', channel: 'DramaClubDad' },
      { id: 'TfHfb2Lh3sc', title: 'Porta Cipher – Explained in Under 5 Minutes', channel: 'Your SciOly Coach' },
    ],
  },
  {
    id: 'cryptarithm',
    name: 'Cryptarithm',
    emoji: '🔢',
    color: '#9b5de5',
    tagline: 'Math with letters',
    difficulty: 4,
    points: '70–90 pts',
    what: 'A math problem where every digit is replaced by a letter. Same letter = same digit, and different letters = different digits. Figure out which digit each letter stands for!',
    steps: [
      'Look at the leftmost column first. A carry can only be 1.',
      'Look for columns like A + A = A (that means A = 0).',
      'Work column by column from the right, keeping track of carries.',
      'Numbers never start with 0.',
    ],
    example: { plain: 'SEND + MORE = MONEY', cipher: '9567 + 1085 = 10652', note: 'M must be 1 because two 4-digit numbers add up to less than 20000.' },
    tips: ['Make a 0–9 table and cross off digits as you use them.', 'Try a guess and check it. A contradiction is useful information!'],
    videos: [
      { id: 'qwikGHbIbwM', title: 'How to Solve Cryptarithms (Codebusters)', channel: 'Your SciOly Coach' },
      { id: '5l2becjkYMo', title: 'Cryptarithms – SEND + MORE = MONEY', channel: 'Inquisitive Kids' },
      { id: '30olzRYpmu4', title: 'Cryptarithm – Codebusters – Science Olympiad', channel: 'Teen STEMentor' },
    ],
  },
  {
    id: 'aristocrat',
    name: 'Aristocrat',
    emoji: '🎩',
    color: '#d6336c',
    tagline: 'The king of ciphers',
    difficulty: 5,
    points: '80–100 pts',
    what: 'Every letter is replaced by a different letter with no pattern, and spaces stay put. You solve it like a detective using letter counts, short words and patterns.',
    steps: [
      'Count the letters. The most common is probably E, T, A or O.',
      'One-letter words are A or I.',
      'Common 3-letter words: THE, AND, FOR, ARE, YOU.',
      'Look for patterns like double letters (LL, EE, SS, OO) and apostrophes.',
      'A letter never stands for itself.',
    ],
    example: { plain: 'THE CAT', cipher: 'QIF RNQ', note: 'Q appears twice, at the start of THE and the end of CAT, so Q = T!' },
    tips: ['There is a timed Aristocrat at the start of the test: solve it in under 10 minutes for bonus points!', 'Bonus = (600 − seconds) ÷ 5. Solving in 3 minutes earns 84 bonus points.'],
    videos: [
      { id: 'tKSqkglfqJU', title: 'Aristocrat Cipher for Codebusters A', channel: 'North Carolina Science Olympiad' },
      { id: '45FYW9eSObo', title: 'Codebusters – Aristocrat (K1 Alphabet) Introduction', channel: 'BKB Olympiad' },
      { id: 'KLDnnigj1Xs', title: 'Aristocrat Ciphers Explained', channel: 'Your SciOly Coach' },
    ],
  },
];

export const GENERAL_VIDEOS: Video[] = [
  { id: 'OPveCcSrb14', title: 'Codebusters Tips & Tricks for 2026–27', channel: 'Teen STEMentor' },
];

export const cipherInfo = (id: CipherId) => CIPHERS.find((c) => c.id === id)!;

/** English letter frequency (%) for the reference sheet. */
export const ENGLISH_FREQ: [string, number][] = [
  ['E', 12.7], ['T', 9.1], ['A', 8.2], ['O', 7.5], ['I', 7.0], ['N', 6.7], ['S', 6.3], ['H', 6.1], ['R', 6.0],
  ['D', 4.3], ['L', 4.0], ['C', 2.8], ['U', 2.8], ['M', 2.4], ['W', 2.4], ['F', 2.2], ['G', 2.0], ['Y', 2.0],
  ['P', 1.9], ['B', 1.5], ['V', 1.0], ['K', 0.8], ['J', 0.15], ['X', 0.15], ['Q', 0.10], ['Z', 0.07],
];
