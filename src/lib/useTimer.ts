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

/** Friendly duration: 45s, 12m, 1h 5m, 26.5h */
export function fmtDuration(sec: number): string {
  if (!sec || sec < 1) return '0m';
  if (sec < 60) return `${Math.round(sec)}s`;
  const m = Math.round(sec / 60);
  if (m < 60) return `${m}m`;
  const h = sec / 3600;
  if (h < 10) return `${Math.floor(h)}h ${Math.round((h % 1) * 60)}m`;
  return `${h.toFixed(1)}h`;
}
