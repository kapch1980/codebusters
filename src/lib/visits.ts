import { VISIT_COUNTER } from '../config';

const SESSION_FLAG = 'codebusters-academy:counted';

/** Count this visit (once per browser session) and return the total, or undefined if unavailable. */
export async function fetchVisits(): Promise<number | undefined> {
  if (!VISIT_COUNTER.enabled) return undefined;
  let counted = false;
  try { counted = sessionStorage.getItem(SESSION_FLAG) === '1'; } catch { /* storage blocked */ }
  const action = import.meta.env.PROD && !counted ? 'hit' : 'get';
  try {
    const res = await fetch(`https://abacus.jasoncameron.dev/${action}/${VISIT_COUNTER.namespace}/${VISIT_COUNTER.key}`);
    if (!res.ok) return undefined;
    const { value } = (await res.json()) as { value?: number };
    if (action === 'hit') { try { sessionStorage.setItem(SESSION_FLAG, '1'); } catch { /* ignore */ } }
    return typeof value === 'number' ? value : undefined;
  } catch {
    return undefined; // counter is a nice-to-have; never break the page
  }
}
