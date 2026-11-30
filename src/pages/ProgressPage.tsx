import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LEVELS } from '../ciphers/types';
import { CIPHERS } from '../data/catalog';
import { BADGES } from '../lib/badges';
import { emptyProgress, levelKey } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { fmtDuration, mmss } from '../lib/useTimer';

export function ProgressPage() {
  const { progress, update, cloudEnabled, user, signIn, signOut, syncState } = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);
  const total = Object.values(progress.solved).reduce((a, b) => a + b, 0);

  return (
    <div className="page">
      <h1>🏅 My progress</h1>
      {cloudEnabled && (
        <div className="card account">
          {user ? (
            <>
              {user.photo ? <img className="avatar big" src={user.photo} alt="" referrerPolicy="no-referrer" /> : <span className="avatar big">{user.name[0]}</span>}
              <div>
                <b>{user.name}</b>
                <div className="small muted">{user.email}</div>
                <div className="small">{{ idle: '', saving: '☁️ Saving…', saved: '✅ Progress saved to your account', error: '⚠️ Couldn’t save right now. We’ll keep trying, and it’s safe on this device.' }[syncState]}</div>
              </div>
              <button className="btn small ghost" onClick={signOut}>Log out</button>
            </>
          ) : (
            <>
              <span className="account-icon">💾</span>
              <div>
                <b>Log in to save your progress</b>
                <div className="small muted">Optional. Keep your stars and badges safe and pick up on any device. Ask a parent to help you log in with Google.</div>
              </div>
              <button className="btn primary" onClick={signIn}>Log in with Google</button>
            </>
          )}
        </div>
      )}
      <div className="stats">
        <div className="stat"><b>⭐ {progress.points}</b><small>points</small></div>
        <div className="stat"><b>🧩 {total}</b><small>puzzles solved</small></div>
        <div className="stat"><b>🔥 {progress.streak.count}</b><small>day streak (best {progress.streak.best})</small></div>
        <div className="stat"><b>⏱️ {progress.bestBonus}</b><small>best bonus{progress.bestBonusSeconds ? ` · ${mmss(progress.bestBonusSeconds)}` : ''}</small></div>
      </div>
      <div className="stats" style={{ marginTop: '0.8rem' }}>
        <div className="stat"><b>⏳ {fmtDuration(progress.timeSec ?? 0)}</b><small>time practicing on the site</small></div>
        <div className="stat"><b>🧩 {fmtDuration(Object.values(progress.puzzleSec ?? {}).reduce((a, b) => a + b, 0))}</b><small>time spent on puzzles</small></div>
        <div className="stat"><b>💡 {progress.hints ?? 0}</b><small>hints and letter reveals used</small></div>
      </div>

      <h2>Badges ({progress.badges.length}/{BADGES.length})</h2>
      <div className="badges">
        {BADGES.map((b) => {
          const got = progress.badges.includes(b.id);
          return (
            <div key={b.id} className={`badge ${got ? 'got' : ''}`}>
              <span>{got ? b.emoji : '🔒'}</span>
              <b>{b.name}</b>
              <small>{b.how}</small>
            </div>
          );
        })}
      </div>

      <h2>Cipher by cipher</h2>
      <div className="card scroll-x">
        <table className="progress-table">
          <thead><tr><th>Cipher</th>{LEVELS.map((l) => <th key={l}>{l}</th>)}<th>Time</th></tr></thead>
          <tbody>
            {CIPHERS.map((c) => (
              <tr key={c.id}>
                <td><Link to={`/learn/${c.id}`}>{c.emoji} {c.name}</Link></td>
                {LEVELS.map((l) => (
                  <td key={l}>
                    {progress.solved[levelKey(c.id, l)] ?? 0} solved
                    <br /><small className="muted">⭐ {progress.stars[levelKey(c.id, l)] ?? 0}</small>
                  </td>
                ))}
                <td>{fmtDuration(Object.entries(progress.puzzleSec ?? {}).filter(([k]) => k.startsWith(c.id + ':')).reduce((a, [, v]) => a + v, 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {progress.mockTests.length > 0 && (
        <>
          <h2>Mock tests</h2>
          <div className="card">
            <ul className="mock-list">
              {progress.mockTests.slice().reverse().slice(0, 10).map((m) => (
                <li key={m.date}>{new Date(m.date).toLocaleDateString()}: <b>{m.score + m.bonus}</b> pts ({m.score}/{m.max}{m.bonus ? ` + ${m.bonus} bonus` : ''})</li>
              ))}
            </ul>
          </div>
        </>
      )}

      <h2>Settings</h2>
      <div className="card settings">
        <label>Agent nickname (stays on this device):
          <input className="text-in" value={progress.name ?? ''} maxLength={16} placeholder="e.g. Shadow" onChange={(e) => update((p) => ({ ...p, name: e.target.value.replace(/[^\w ]/g, '') }))} />
        </label>
        <label className="check">
          <input type="checkbox" checked={progress.unlockAll} onChange={(e) => update((p) => ({ ...p, unlockAll: e.target.checked }))} />
          Unlock all levels (for coaches or experienced kids). Tip: add <code>?unlock=all</code> to any link to do this automatically.
        </label>
        <div>
          {confirmReset ? (
            <span>Erase all progress on this device? <button className="btn small danger" onClick={() => { update(() => emptyProgress()); setConfirmReset(false); }}>Yes, erase</button> <button className="btn small" onClick={() => setConfirmReset(false)}>Cancel</button></span>
          ) : (
            <button className="btn small ghost" onClick={() => setConfirmReset(true)}>Reset progress…</button>
          )}
        </div>
        <p className="small muted">
          {user ? 'Progress is saved in this browser and in your account.' : 'Progress is saved in this browser only. Clearing browser data or switching devices starts fresh' + (cloudEnabled ? ', unless you log in.' : '.')}
        </p>
      </div>
    </div>
  );
}
