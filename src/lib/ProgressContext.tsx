import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Problem } from '../ciphers/types';
import { CLOUD_ENABLED } from '../config';
import { awardBadges } from './badges';
import { celebrate } from './celebrate';
import { cloud, statKey, track } from './cloud';
import type { CloudUser } from './firebase';
import { mergeProgress } from './mergeProgress';
import { activeStore, bumpStreak, emptyProgress, type Progress } from './progress';
import { unlockFlag } from './urlFlags';

/** How much help/time a puzzle took (for the kid's stats and the admin dashboard). */
export interface Effort { seconds: number; hint: boolean; reveals: number }

/** Something to pop up in the corner: a new badge or a notice. */
export interface Toast { emoji: string; name: string; label?: string }

interface Ctx {
  progress: Progress;
  recordSolve: (p: Problem, stars: number, effort?: Effort) => { firstTime: boolean };
  recordGiveUp: (p: Problem, effort?: Effort) => void;
  recordAbandon: (p: Problem, effort: Effort) => void;
  recordBonus: (bonus: number, seconds: number) => void;
  recordMock: (score: number, max: number, bonus: number) => void;
  update: (fn: (p: Progress) => Progress) => void;
  toast: Toast[];
  dismissToast: () => void;
  /* optional Google login */
  cloudEnabled: boolean;
  user: CloudUser | null;
  authReady: boolean;
  isAdmin: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  syncState: 'idle' | 'saving' | 'saved' | 'error';
}

const ProgressCtx = createContext<Ctx | null>(null);

/** Quiz answers are tracked separately so they don't unlock puzzle levels. */
const statLevel = (p: Problem) => (p.kind === 'choice' || p.kind === 'blank' ? 'quiz' : p.level);

/** Counter fields for time/hints on one puzzle (zero values dropped to keep writes small). */
function effortFields(prob: Problem, e?: Effort): Record<string, number> {
  if (!e) return {};
  const lvl = statLevel(prob);
  const helped = (e.hint ? 1 : 0) + e.reveals;
  const f: Record<string, number> = {
    [statKey('ts', prob.cipher, lvl)]: e.seconds,
    puzzleSec: e.seconds,
    [statKey('h', prob.cipher, lvl)]: e.hint ? 1 : 0,
    [statKey('r', prob.cipher, lvl)]: e.reveals,
    hints: helped,
  };
  return Object.fromEntries(Object.entries(f).filter(([, v]) => v > 0));
}

/** Add puzzle time + hints to the kid's own progress. */
const addEffort = (p: Progress, prob: Problem, e?: Effort): Progress => {
  if (!e) return p;
  const k = `${prob.cipher}:${statLevel(prob)}`;
  return {
    ...p,
    puzzleSec: { ...(p.puzzleSec ?? {}), [k]: ((p.puzzleSec ?? {})[k] ?? 0) + e.seconds },
    hints: (p.hints ?? 0) + (e.hint ? 1 : 0) + e.reveals,
  };
};

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => activeStore.load());
  const [toast, setToast] = useState<Toast[]>([]);
  const [user, setUser] = useState<CloudUser | null>(null);
  const [authReady, setAuthReady] = useState(!CLOUD_ENABLED);
  const [isAdmin, setIsAdmin] = useState(false);
  const [syncState, setSyncState] = useState<Ctx['syncState']>('idle');
  const synced = useRef(false); // true once cloud + local have been merged for the current user
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => { activeStore.save(progress); }, [progress]);

  // URL feature flag: ?unlock=all / ?unlock=off (checked on load and whenever the URL changes).
  useEffect(() => {
    const apply = () => {
      const flag = unlockFlag();
      if (flag === undefined) return;
      setProgress((p) => {
        if (p.unlockAll === flag) return p;
        setToast((t) => [...t, flag ? { emoji: '🔓', name: 'All levels unlocked', label: 'Unlock mode' } : { emoji: '🔒', name: 'Levels locked again', label: 'Unlock mode' }]);
        return { ...p, unlockAll: flag };
      });
    };
    apply();
    window.addEventListener('hashchange', apply);
    return () => window.removeEventListener('hashchange', apply);
  }, []);

  // Count one anonymous session per browser tab (for the admin dashboard).
  useEffect(() => {
    if (!CLOUD_ENABLED) return;
    const KEY = 'codebusters-academy:session';
    try { if (sessionStorage.getItem(KEY)) return; } catch { return; /* storage blocked: skip */ }
    const t = setTimeout(() => {
      try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ }
      track({ sessions: 1 });
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  // Login: on sign-in, merge cloud progress with this device's progress, then keep the cloud copy updated.
  useEffect(() => {
    if (!CLOUD_ENABLED) return;
    let unsub: (() => void) | undefined;
    let cancelled = false;
    cloud().then((c) => {
      if (!c || cancelled) return;
      unsub = c.watchAuth(async (u) => {
        synced.current = false;
        setUser(u);
        setAuthReady(true);
        if (!u) { setIsAdmin(false); setSyncState('idle'); return; }
        c.checkAdmin(u.email).then(setIsAdmin);
        try {
          setSyncState('saving');
          const remote = await c.loadCloudProgress(u.uid);
          // Progress made while logged out joins the account. Progress that belongs to a
          // *different* account (shared computer) never leaks into this one.
          const OWNER = 'codebusters-academy:owner';
          let owner: string | null = null;
          try { owner = localStorage.getItem(OWNER); localStorage.setItem(OWNER, u.uid); } catch { /* ignore */ }
          const local = owner && owner !== u.uid ? { ...emptyProgress(), unlockAll: progressRef.current.unlockAll } : progressRef.current;
          const merged = remote ? mergeProgress(local, remote) : local;
          setProgress(merged);
          await c.saveCloudProgress(u, merged, !remote);
          synced.current = true;
          setSyncState('saved');
          if (!remote) setToast((t) => [...t, { emoji: '💾', name: 'Your progress is saved!', label: `Hi ${u.name.split(' ')[0]}` }]);
        } catch {
          setSyncState('error');
        }
      });
    }).catch(() => setAuthReady(true));
    return () => { cancelled = true; unsub?.(); };
  }, []);

  // Save to the cloud a moment after progress changes (only once merged, only when logged in).
  useEffect(() => {
    if (!user || !synced.current) return;
    setSyncState('saving');
    const t = setTimeout(() => {
      cloud()
        .then((c) => c?.saveCloudProgress(user, progress))
        .then(() => setSyncState('saved'))
        .catch(() => setSyncState('error'));
    }, 1200);
    return () => clearTimeout(t);
  }, [progress, user]);

  const signIn = useCallback(async () => {
    const c = await cloud();
    try { await c?.signInGoogle(); } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      if (!code.includes('popup-closed') && !code.includes('cancelled-popup')) {
        setToast((t) => [...t, { emoji: '⚠️', name: 'Login didn’t work. Please try again.', label: 'Oops' }]);
      }
    }
  }, []);

  const signOut = useCallback(async () => {
    const c = await cloud();
    await c?.signOutUser();
    setToast((t) => [...t, { emoji: '👋', name: 'Logged out. Your progress is saved in your account.', label: 'See you soon' }]);
  }, []);

  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const { progress: next, fresh } = awardBadges(fn(prev));
      if (fresh.length) {
        setToast((t) => [...t, ...fresh.map((b) => ({ emoji: b.emoji, name: b.name, label: 'New badge!' }))]);
        setTimeout(() => celebrate('big'), 300);
      }
      return next;
    });
  }, []);

  const recordSolve = useCallback(
    (prob: Problem, stars: number, effort?: Effort) => {
      const firstTime = !progress.solvedIds.includes(prob.id);
      const lvl = statLevel(prob);
      if (firstTime) track({ solves: 1, [statKey('s', prob.cipher, lvl)]: 1, [statKey('t', prob.cipher, lvl)]: stars, ...effortFields(prob, effort) });
      update((p0) => {
        const p = addEffort(p0, prob, effort);
        if (p.solvedIds.includes(prob.id)) return bumpStreak(p);
        const k = `${prob.cipher}:${lvl}`;
        return bumpStreak({
          ...p,
          solved: { ...p.solved, [k]: (p.solved[k] ?? 0) + 1 },
          stars: { ...p.stars, [k]: (p.stars[k] ?? 0) + stars },
          solvedIds: [...p.solvedIds.slice(-2000), prob.id],
          points: p.points + Math.round((prob.points * stars) / 3),
        });
      });
      return { firstTime };
    },
    [progress.solvedIds, update],
  );

  const recordGiveUp = useCallback((prob: Problem, effort?: Effort) => {
    track({ giveups: 1, [statKey('g', prob.cipher, statLevel(prob))]: 1, ...effortFields(prob, effort) });
    if (effort) setProgress((p) => addEffort(p, prob, effort));
  }, []);

  const recordAbandon = useCallback((prob: Problem, effort: Effort) => {
    track({ [statKey('x', prob.cipher, statLevel(prob))]: 1, ...effortFields(prob, effort) });
    setProgress((p) => addEffort(p, prob, effort));
  }, []);

  // Active time on the site: counts only while the tab is visible AND someone touched it in the last minute.
  useEffect(() => {
    let lastInput = Date.now();
    let pending = 0;
    const touch = () => { lastInput = Date.now(); };
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart', 'mousemove'] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const tick = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastInput < 60_000) pending += 10;
    }, 10_000);
    const flush = () => {
      if (pending < 10) return;
      const n = pending;
      pending = 0;
      track({ activeSec: n });
      setProgress((p) => ({ ...p, timeSec: (p.timeSec ?? 0) + n }));
    };
    const every = setInterval(flush, 60_000);
    const onVis = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch));
      clearInterval(tick);
      clearInterval(every);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', flush);
    };
  }, []);

  const recordBonus = useCallback(
    (bonus: number, seconds: number) => {
      track({ drills: 1 });
      update((p) =>
        bumpStreak({
          ...p,
          points: p.points + bonus,
          bestBonus: Math.max(p.bestBonus, bonus),
          bestBonusSeconds: bonus > p.bestBonus ? seconds : p.bestBonusSeconds,
        }),
      );
    },
    [update],
  );

  const recordMock = useCallback(
    (score: number, max: number, bonus: number) => {
      track({ mocks: 1 });
      update((p) =>
        bumpStreak({
          ...p,
          points: p.points + Math.round(score / 10),
          mockTests: [...p.mockTests, { date: new Date().toISOString(), score, max, bonus }].slice(-50),
        }),
      );
    },
    [update],
  );

  return (
    <ProgressCtx.Provider
      value={{
        progress, recordSolve, recordGiveUp, recordAbandon, recordBonus, recordMock, update, toast,
        dismissToast: () => setToast((t) => t.slice(1)),
        cloudEnabled: CLOUD_ENABLED, user, authReady, isAdmin, signIn, signOut, syncState,
      }}
    >
      {children}
    </ProgressCtx.Provider>
  );
}

export function useProgress() {
  const c = useContext(ProgressCtx);
  if (!c) throw new Error('useProgress outside provider');
  return c;
}
