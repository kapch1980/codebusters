import { CLOUD_ENABLED } from '../config';

/** Lazy handle to the Firebase module. Returns undefined when login isn't configured. */
export const cloud = () => (CLOUD_ENABLED ? import('./firebase') : Promise.resolve(undefined));

/** Counter keys used in daily/{date} docs. Keep in sync with firestore.rules (scripts/gen-rules.mjs). */
/** s=solves t=stars g=give-ups h=hints shown r=letters revealed ts=seconds on puzzles x=left unfinished */
export type StatKind = 's' | 't' | 'g' | 'h' | 'r' | 'ts' | 'x';
export const statKey = (kind: StatKind, cipher: string, level: string) => `${kind}_${cipher}_${level}`;

/** Bump anonymous daily counters (no-op when cloud is off). */
export function track(fields: Record<string, number>) {
  if (!CLOUD_ENABLED) return;
  cloud().then((c) => c?.bumpDaily(fields)).catch(() => {});
}
