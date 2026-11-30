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

/** Something to pop up in the corner: a new badge or a notice. */
export interface Toast { emoji: string; name: string; label?: string }

interface Ctx {
  progress: Progress;
  recordSolve: (p: Problem, stars: number) => { firstTime: boolean };
  recordGiveUp: (p: Problem) => void;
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
    (prob: Problem, stars: number) => {
      const firstTime = !progress.solvedIds.includes(prob.id);
      const lvl = statLevel(prob);
      if (firstTime) track({ solves: 1, [statKey('s', prob.cipher, lvl)]: 1, [statKey('t', prob.cipher, lvl)]: stars });
      update((p) => {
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

  const recordGiveUp = useCallback((prob: Problem) => {
    track({ giveups: 1, [statKey('g', prob.cipher, statLevel(prob))]: 1 });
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
        progress, recordSolve, recordGiveUp, recordBonus, recordMock, update, toast,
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
