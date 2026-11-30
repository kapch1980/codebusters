import { problemFromRow } from '../ciphers/fromSheet';
import type { CipherId, Problem } from '../ciphers/types';
import { GOOGLE_SHEET_ID, SHEET_TABS } from '../config';
import { parseCsv } from './csv';

import atbashCsv from '../../sheet-template/Atbash.csv?raw';
import caesarCsv from '../../sheet-template/Caesar.csv?raw';
import baconianCsv from '../../sheet-template/Baconian.csv?raw';
import portaCsv from '../../sheet-template/Porta.csv?raw';
import aristocratCsv from '../../sheet-template/Aristocrat.csv?raw';
import cryptarithmCsv from '../../sheet-template/Cryptarithm.csv?raw';

const BUNDLED: Record<CipherId, string> = {
  atbash: atbashCsv,
  caesar: caesarCsv,
  baconian: baconianCsv,
  porta: portaCsv,
  aristocrat: aristocratCsv,
  cryptarithm: cryptarithmCsv,
};

const cache = new Map<CipherId, Promise<{ problems: Problem[]; fromSheet: boolean }>>();

export const rowsToProblems = (cipher: CipherId, csv: string) =>
  parseCsv(csv)
    .map((r, i) => problemFromRow(cipher, r, i))
    .filter((p): p is Problem => !!p);

/** Challenge sets for a cipher: live from the Google Sheet if configured, else the bundled samples. */
export function loadChallengeSet(cipher: CipherId) {
  if (!cache.has(cipher)) {
    cache.set(
      cipher,
      (async () => {
        if (GOOGLE_SHEET_ID) {
          try {
            const url = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(SHEET_TABS[cipher])}`;
            const res = await fetch(url);
            if (res.ok) {
              const problems = rowsToProblems(cipher, await res.text());
              if (problems.length) return { problems, fromSheet: true };
            }
          } catch {
            /* fall back to bundled */
          }
        }
        return { problems: rowsToProblems(cipher, BUNDLED[cipher]), fromSheet: false };
      })(),
    );
  }
  return cache.get(cipher)!;
}
