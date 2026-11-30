import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { fetchVisits } from '../lib/visits';
import { useProgress } from '../lib/ProgressContext';
import { AdSlot } from './AdSlot';
import { ReportButton } from './ReportButton';

export function Layout() {
  const { progress, toast, dismissToast, cloudEnabled, user, authReady, isAdmin, signIn } = useProgress();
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
          {isAdmin && <NavLink to="/admin">📊 Admin</NavLink>}
          <NavLink to="/progress" className="me">
            <span>🏅 {progress.badges.length}</span>
            <span>🔥 {progress.streak.count}</span>
            <span>⭐ {progress.points}</span>
            {user && (user.photo ? <img className="avatar" src={user.photo} alt="" referrerPolicy="no-referrer" /> : <span className="avatar">{user.name[0]}</span>)}
          </NavLink>
          {cloudEnabled && authReady && !user && (
            <button className="btn small login-btn" onClick={signIn} title="Optional: keep your progress safe and use it on any device">
              💾 Log in to save your progress
            </button>
          )}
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
            {cloudEnabled
              ? <>No sign-up needed. Progress is saved in this browser, and you can log in with Google (optional) to keep it safe on any device. ·{' '}</>
              : <>No sign-up. Progress is saved only in this browser. We don’t collect personal information. ·{' '}</>}
            <NavLink to="/about">For parents & coaches</NavLink>
            {cloudEnabled && <> · <ReportButton className="linkish" /></>}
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
