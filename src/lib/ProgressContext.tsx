import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Problem } from '../ciphers/types';
import { awardBadges } from './badges';
import { unlockFlag } from './urlFlags';
import { celebrate } from './celebrate';
import { activeStore, bumpStreak, levelKey, type Progress } from './progress';

/** Something to pop up in the corner: a new badge or a notice. */
export interface Toast { emoji: string; name: string; label?: string }

interface Ctx {
  progress: Progress;
  recordSolve: (p: Problem, stars: number) => { firstTime: boolean };
  recordBonus: (bonus: number, seconds: number) => void;
  recordMock: (score: number, max: number, bonus: number) => void;
  update: (fn: (p: Progress) => Progress) => void;
  toast: Toast[];
  dismissToast: () => void;
}

const ProgressCtx = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => activeStore.load());
  const [toast, setToast] = useState<Toast[]>([]);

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
      update((p) => {
        if (p.solvedIds.includes(prob.id)) return bumpStreak(p);
        const k = levelKey(prob.cipher, prob.level);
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

  const recordBonus = useCallback(
    (bonus: number, seconds: number) =>
      update((p) =>
        bumpStreak({
          ...p,
          points: p.points + bonus,
          bestBonus: Math.max(p.bestBonus, bonus),
          bestBonusSeconds: bonus > p.bestBonus ? seconds : p.bestBonusSeconds,
        }),
      ),
    [update],
  );

  const recordMock = useCallback(
    (score: number, max: number, bonus: number) =>
      update((p) =>
        bumpStreak({
          ...p,
          points: p.points + Math.round(score / 10),
          mockTests: [...p.mockTests, { date: new Date().toISOString(), score, max, bonus }].slice(-50),
        }),
      ),
    [update],
  );

  return (
    <ProgressCtx.Provider
      value={{ progress, recordSolve, recordBonus, recordMock, update, toast, dismissToast: () => setToast((t) => t.slice(1)) }}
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
