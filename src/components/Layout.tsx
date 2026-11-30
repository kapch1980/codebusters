import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { fetchVisits } from '../lib/visits';
import { useProgress } from '../lib/ProgressContext';
import { AdSlot } from './AdSlot';

export function Layout() {
  const { progress, toast, dismissToast } = useProgress();
  const loc = useLocation();
  const [visits, setVisits] = useState<number>();
  useEffect(() => { fetchVisits().then(setVisits); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => {
    if (!toast.length) return;
    const t = setTimeout(dismissToast, 4500);
    return () => clearTimeout(t);
  }, [toast, dismissToast]);

  return (
    <div className="app">
      <header className="top no-print">
        <NavLink to="/" className="brand">
          <span className="brand-icon">🕵️</span>
          <span>Codebusters<b>Academy</b></span>
        </NavLink>
        <nav>
          <NavLink to="/" end>Learn</NavLink>
          <NavLink to="/quiz">⚡ Quiz</NavLink>
          <NavLink to="/drill">⏱️ Timed</NavLink>
          <NavLink to="/mock">📝 Mock Test</NavLink>
          <NavLink to="/print">🖨️ Print</NavLink>
          <NavLink to="/reference">📋 Reference</NavLink>
          <NavLink to="/progress" className="me">
            <span>🏅 {progress.badges.length}</span>
            <span>🔥 {progress.streak.count}</span>
            <span>⭐ {progress.points}</span>
          </NavLink>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <AdSlot />
      <footer className="no-print">
        <p>
          Made for curious kids practicing for Science Olympiad <b>Codebusters</b>. Free forever.
          <br />
          <span className="muted small">
            No sign-up. Progress is saved only in this browser. We don’t collect personal information. ·{' '}
            <NavLink to="/about">For parents & coaches</NavLink>
          </span>
          {visits !== undefined && (
            <>
              <br />
              <span className="visits" title="Total visits to Codebusters Academy">👀 {visits.toLocaleString()} {visits === 1 ? 'visit' : 'visits'} so far</span>
            </>
          )}
        </p>
      </footer>
      {toast[0] && (
        <div className="toast" role="status" onClick={dismissToast}>
          <span className="toast-emoji">{toast[0].emoji}</span>
          <div>
            <small>{toast[0].label}</small>
            <b>{toast[0].name}</b>
          </div>
        </div>
      )}
    </div>
  );
}
