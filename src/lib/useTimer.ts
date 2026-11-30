import { useEffect, useState } from 'react';

/** Seconds elapsed since `start` (ms), ticking each second while running. */
export function useElapsed(start: number | undefined, running = true) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!start || !running) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [start, running]);
  return start ? Math.max(0, Math.floor((now - start) / 1000)) : 0;
}

export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const bonusFor = (seconds: number) => (seconds < 600 ? Math.round((600 - seconds) / 5) : 0);
