import { UNLOCK_PARAM } from '../config';

/** Read a query param from either the real query string (?x=1#/…) or the hash route (#/…?x=1). */
export function urlParam(name: string): string | null {
  const fromSearch = new URLSearchParams(window.location.search).get(name);
  if (fromSearch !== null) return fromSearch;
  const hash = window.location.hash;
  const q = hash.indexOf('?');
  return q >= 0 ? new URLSearchParams(hash.slice(q + 1)).get(name) : null;
}

/** true = unlock everything, false = lock again, undefined = flag not present. */
export function unlockFlag(): boolean | undefined {
  const v = urlParam(UNLOCK_PARAM)?.toLowerCase();
  if (v === undefined || v === null) return undefined;
  if (['all', '1', 'true', 'on', 'yes'].includes(v)) return true;
  if (['off', '0', 'false', 'no', 'none'].includes(v)) return false;
  return undefined;
}
