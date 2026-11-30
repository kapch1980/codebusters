import { problemFromRow } from '../ciphers/fromSheet';
import type { CipherId, Problem } from '../ciphers/types';
import { GOOGLE_SHEET_ID, SHEET_TABS } from '../config';
import { parseCsv } from './csv';
import { lettersOnly } from './text';
import { parseEquation } from '../ciphers/cryptarithm';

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

export interface SetReport {
  cipher: CipherId;
  fromSheet: boolean;
  sheetError?: string;
  loaded: number;
  failed: { row: number; text: string; reason: string }[];
}

function whyRowFailed(cipher: CipherId, r: Record<string, string>): string {
  if (cipher === 'cryptarithm') {
    if (!parseEquation(r.ciphertext || r.plaintext || '')) return 'Puzzle must look like “SEND + MORE = MONEY” in the ciphertext column';
    return 'This puzzle has no solution (check the letters, or the given letters in “key”)';
  }
  if (!lettersOnly(r.plaintext ?? '')) return 'plaintext is empty';
  if (cipher === 'porta' && !lettersOnly(r.key ?? '')) return 'Porta needs a keyword in the “key” column';
  if (cipher === 'caesar' && !r.ciphertext && !Number.isFinite(Number(r.key))) return 'Caesar needs a shift number in the “key” column';
  return 'Could not read this row';
}

/** Admin "Content tools": what loaded for each cipher, and which rows were skipped and why. */
export async function diagnoseSet(cipher: CipherId): Promise<SetReport> {
  let csv = BUNDLED[cipher];
  let fromSheet = false;
  let sheetError: string | undefined;
  if (GOOGLE_SHEET_ID) {
    try {
      const url = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(SHEET_TABS[cipher])}&cb=${Date.now()}`;
      const res = await fetch(url);
      if (res.ok) { csv = await res.text(); fromSheet = true; } else sheetError = `Sheet returned HTTP ${res.status}. Is it shared “Anyone with the link → Viewer”?`;
    } catch {
      sheetError = 'Could not reach the Google Sheet (sharing settings or network).';
    }
  }
  const rows = parseCsv(csv);
  const failed: SetReport['failed'] = [];
  let loaded = 0;
  rows.forEach((r, i) => {
    if (problemFromRow(cipher, r, i)) loaded++;
    else failed.push({ row: i + 2, text: r.plaintext || r.ciphertext || '(empty)', reason: whyRowFailed(cipher, r) });
  });
  return { cipher, fromSheet, sheetError, loaded, failed };
}

/** Forget cached sets so the next visit re-reads the sheet. */
export const clearSetCache = () => cache.clear();
