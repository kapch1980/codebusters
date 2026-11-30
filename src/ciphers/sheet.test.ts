import { describe, expect, it } from 'vitest';
import { rowsToProblems } from '../lib/sheets';
import { solveCryptarithm } from './cryptarithm';
import type { CipherId } from './types';

import Atbash from '../../sheet-template/Atbash.csv?raw';
import Caesar from '../../sheet-template/Caesar.csv?raw';
import Baconian from '../../sheet-template/Baconian.csv?raw';
import Porta from '../../sheet-template/Porta.csv?raw';
import Aristocrat from '../../sheet-template/Aristocrat.csv?raw';
import Cryptarithm from '../../sheet-template/Cryptarithm.csv?raw';

const FILES: Record<string, string> = { Atbash, Caesar, Baconian, Porta, Aristocrat, Cryptarithm };
const read = (n: string) => FILES[n];

describe('bundled challenge sets', () => {
  const tabs: [CipherId, string][] = [
    ['atbash', 'Atbash'], ['caesar', 'Caesar'], ['baconian', 'Baconian'],
    ['porta', 'Porta'], ['aristocrat', 'Aristocrat'], ['cryptarithm', 'Cryptarithm'],
  ];
  for (const [c, f] of tabs)
    it(`${f}.csv parses every row`, () => {
      const lines = read(f).trim().split('\n').length - 1;
      const probs = rowsToProblems(c, read(f));
      expect(probs).toHaveLength(lines);
      for (const p of probs) if (p.equation) {
        expect(solveCryptarithm(p.equation, p.givenDigits, 3).length).toBe(1);
        expect(Object.keys(p.givenDigits ?? {})).toHaveLength(0); // like the real test: no clues
      }
    });
});
