import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GOOGLE_SHEET_ID, SHEET_TABS } from '../config';
import { CIPHERS } from '../data/catalog';
import { cloud } from '../lib/cloud';
import type { ReportRow, UserRow } from '../lib/firebase';
import { useProgress } from '../lib/ProgressContext';
import { clearSetCache, diagnoseSet, type SetReport } from '../lib/sheets';
import { fetchVisits } from '../lib/visits';
import { fmtDuration } from '../lib/useTimer';

type Tab = 'overview' | 'ciphers' | 'users' | 'reports' | 'content';
type Daily = { day: string; counts: Record<string, number> };
const LEVELS = ['easy', 'medium', 'hard', 'quiz'] as const;
const DAY = 86_400_000;

/** Last `n` UTC days as YYYY-MM-DD (daily docs are keyed by UTC date). */
const lastDays = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * DAY).toISOString().slice(0, 10));

export default function AdminPage() {
  const { cloudEnabled, user, authReady, isAdmin, signIn } = useProgress();

  if (!cloudEnabled) {
    return (
      <div className="page narrow">
        <h1>📊 Admin dashboard</h1>
        <div className="card">
          <p>Login isn’t switched on yet. Follow <code>docs/FIREBASE_SETUP.md</code> to connect Firebase (about 10 minutes), then come back here.</p>
        </div>
      </div>
    );
  }
  if (!authReady) return <div className="page narrow"><p className="muted">Checking your login…</p></div>;
  if (!user) {
    return (
      <div className="page narrow">
        <h1>📊 Admin dashboard</h1>
        <div className="card"><p>Log in with an admin Google account to see the dashboard.</p><button className="btn primary" onClick={signIn}>Log in with Google</button></div>
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className="page narrow">
        <h1>📊 Admin dashboard</h1>
        <div className="card">
          <p>You’re logged in as <b>{user.email}</b>, which isn’t an admin.</p>
          <p className="small muted">To add an admin: Firebase console → Firestore → collection <code>admins</code> → add a document whose ID is the Gmail address.</p>
        </div>
      </div>
    );
  }
  return <Dashboard />;
}

function Dashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const [range, setRange] = useState(30);
  const [users, setUsers] = useState<UserRow[]>();
  const [daily, setDaily] = useState<Daily[]>();
  const [visits, setVisits] = useState<number>();
  const [reports, setReports] = useState<ReportRow[]>();
  const [error, setError] = useState<string>();

  const load = useCallback(async () => {
    setError(undefined);
    try {
      const c = (await cloud())!;
      const [u, d, r] = await Promise.all([c.listUsers(), c.listDaily(), c.listReports().catch(() => [])]);
      setUsers(u);
      setDaily(d);
      setReports(r);
    } catch (e) {
      setError(`Couldn’t load data: ${(e as Error).message}. Check that firestore.rules are published.`);
    }
    fetchVisits().then(setVisits);
  }, []);
  useEffect(() => { load(); }, [load]);

  const days = useMemo(() => lastDays(range), [range]);
  const byDay = useMemo(() => new Map((daily ?? []).map((d) => [d.day, d.counts])), [daily]);
  const sum = (key: string) => days.reduce((s, d) => s + (byDay.get(d)?.[key] ?? 0), 0);
  const openReports = (reports ?? []).filter((r) => r.status !== 'done').length;

  return (
    <div className="page admin">
      <div className="admin-head">
        <h1>📊 Admin dashboard</h1>
        <div className="filters" role="group" aria-label="Time range">
          {[7, 30, 90].map((r) => (
            <button key={r} className={`chip ${range === r ? 'on' : ''}`} onClick={() => setRange(r)}>{r} days</button>
          ))}
          <button className="btn small ghost" onClick={load} title="Reload data">↻ Refresh</button>
        </div>
      </div>
      <div className="tabs" role="tablist">
        {(['overview', 'ciphers', 'users', 'reports', 'content'] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {{ overview: '📈 Usage', ciphers: '🧩 Cipher stats', users: '👥 Users', reports: '🚩 Reports', content: '🗂️ Content' }[t]}
            {t === 'reports' && openReports > 0 && <span className="pill">{openReports}</span>}
          </button>
        ))}
      </div>
      {error && <div className="msg">{error}</div>}
      {!users || !daily ? (
        !error && <p className="muted">Loading…</p>
      ) : (
        <>
          {tab === 'overview' && <Overview users={users} days={days} byDay={byDay} sum={sum} visits={visits} />}
          {tab === 'ciphers' && <CipherStats sum={sum} range={range} />}
          {tab === 'users' && <Users users={users} onChange={load} />}
          {tab === 'reports' && <Reports reports={reports ?? []} onChange={load} />}
          {tab === 'content' && <Content />}
        </>
      )}
    </div>
  );
}

/* ───────────── Reports ───────────── */

const KIND_LABEL: Record<string, string> = {
  'wrong-answer': '🤔 Answer looks wrong', typo: '✏️ Typo / confusing', bug: '🐞 Something broken', idea: '💡 Idea', other: '💬 Other',
};

function Reports({ reports, onChange }: { reports: ReportRow[]; onChange: () => void }) {
  const [show, setShow] = useState<'open' | 'all'>('open');
  const [busy, setBusy] = useState<string>();
  const list = reports.filter((r) => show === 'all' || r.status !== 'done');
  const act = async (id: string, fn: (c: NonNullable<Awaited<ReturnType<typeof cloud>>>) => Promise<void>) => {
    setBusy(id);
    try { await fn((await cloud())!); onChange(); } finally { setBusy(undefined); }
  };
  const replyLink = (r: ReportRow) =>
    `mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent('Codebusters Academy: your report')}&body=${encodeURIComponent(
      `Hi ${r.name.split(' ')[0]},\n\nThanks for your report:\n> ${r.message}\n\n`,
    )}`;

  return (
    <section>
      <div className="table-tools">
        <div className="filters" role="group" aria-label="Which reports">
          <button className={`chip ${show === 'open' ? 'on' : ''}`} onClick={() => setShow('open')}>Open</button>
          <button className={`chip ${show === 'all' ? 'on' : ''}`} onClick={() => setShow('all')}>All ({reports.length})</button>
        </div>
      </div>
      {!list.length && <p className="muted">{show === 'open' ? 'No open reports. 🎉' : 'No reports yet.'}</p>}
      {list.map((r) => (
        <div key={r.id} className={`card report ${r.status}`}>
          <div className="report-head">
            <b>{KIND_LABEL[r.kind] ?? r.kind}</b>
            <span className="small muted">{r.createdAt?.toLocaleString() ?? 'just now'}</span>
          </div>
          <p className="report-msg">{r.message}</p>
          <p className="small muted">
            From <b>{r.name}</b> ({r.email}) · page <code>{r.page}</code>
            {r.cipher && <> · {r.cipher} {r.level}</>}
          </p>
          {r.puzzle && (
            <details className="small">
              <summary>Puzzle and expected answer</summary>
              <p>Puzzle: <code className="report-puzzle">{r.puzzle}</code></p>
              <p>Answer: <code className="report-puzzle">{r.answer}</code></p>
              {r.problemId && <p className="muted">ID: <code>{r.problemId}</code></p>}
            </details>
          )}
          <div className="actions">
            <a className="btn small" href={replyLink(r)}>✉️ Reply by email</a>
            {r.status !== 'done' ? (
              <button className="btn small primary" disabled={busy === r.id} onClick={() => act(r.id, (c) => c.setReportStatus(r.id, 'done'))}>✅ Mark done</button>
            ) : (
              <button className="btn small" disabled={busy === r.id} onClick={() => act(r.id, (c) => c.setReportStatus(r.id, 'open'))}>↩️ Reopen</button>
            )}
            <button className="btn small ghost" disabled={busy === r.id} onClick={() => act(r.id, (c) => c.deleteReport(r.id))}>🗑️ Delete</button>
          </div>
        </div>
      ))}
    </section>
  );
}

/* ───────────── Usage overview ───────────── */

function Overview({ users, days, byDay, sum, visits }: {
  users: UserRow[]; days: string[]; byDay: Map<string, Record<string, number>>; sum: (k: string) => number; visits?: number;
}) {
  const now = Date.now();
  const activeWithin = (ms: number) => users.filter((u) => u.lastActive && now - u.lastActive.getTime() < ms).length;
  const solves = sum('solves');
  const giveups = sum('giveups');
  const series = (key: string) => days.map((d) => ({ label: d, value: byDay.get(d)?.[key] ?? 0 }));
  const newUsers = users.filter((u) => u.createdAt && now - u.createdAt.getTime() < days.length * DAY).length;

  return (
    <>
      <div className="stats">
        <Stat value={visits} label="total visits (all time)" />
        <Stat value={sum('sessions')} label={`sessions · last ${days.length} days`} />
        <Stat value={solves} label={`puzzles solved · last ${days.length} days`} />
        <Stat value={solves + giveups ? `${Math.round((giveups / (solves + giveups)) * 100)}%` : '–'} label="gave up (show answer)" />
      </div>
      <div className="stats">
        <Stat value={fmtDuration(sum('activeSec'))} label={`time on site · last ${days.length} days`} />
        <Stat value={sum('sessions') ? fmtDuration(sum('activeSec') / sum('sessions')) : '–'} label="average time per session" />
        <Stat value={solves + giveups ? fmtDuration(sum('puzzleSec') / (solves + giveups)) : '–'} label="average time per puzzle" />
        <Stat value={sum('hints')} label={`hints used (${solves + giveups ? Math.round((sum('hints') / (solves + giveups)) * 10) / 10 : 0} per puzzle)`} />
      </div>
      <div className="stats">
        <Stat value={users.length} label={`logged-in users (${newUsers} new)`} />
        <Stat value={activeWithin(DAY)} label="active today" />
        <Stat value={activeWithin(7 * DAY)} label="active this week" />
        <Stat value={activeWithin(30 * DAY)} label="active this month" />
      </div>
      <div className="chart-grid">
        <div className="card"><h3>Sessions per day</h3><BarChart data={series('sessions')} unit="sessions" /></div>
        <div className="card"><h3>Puzzles solved per day</h3><BarChart data={series('solves')} unit="solved" /></div>
        <div className="card">
          <h3>Minutes on site per day</h3>
          <BarChart data={days.map((d) => ({ label: d, value: Math.round((byDay.get(d)?.activeSec ?? 0) / 60) }))} unit="minutes" />
        </div>
      </div>
      <p className="small muted">
        Sessions, solves, time and hints count everyone, logged in or not, with no personal data. Time on site only counts while the tab is open
        and someone touched it in the last minute. Puzzle time is capped at 30 minutes per puzzle. “Total visits” comes from the footer counter.
        Mock tests: {sum('mocks')} · Timed drills: {sum('drills')} in this range.
      </p>
    </>
  );
}

function Stat({ value, label }: { value?: number | string; label: string }) {
  return (
    <div className="stat">
      <b>{value === undefined ? '–' : typeof value === 'number' ? value.toLocaleString() : value}</b>
      <small>{label}</small>
    </div>
  );
}

/** Single-series bar chart: thin rounded bars, recessive axis, hover tooltip, table fallback. */
function BarChart({ data, unit }: { data: { label: string; value: number }[]; unit: string }) {
  const [hover, setHover] = useState<number>();
  const W = 640, H = 200, padL = 34, padB = 22, padT = 10;
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = max <= 5 ? 5 : Math.ceil(max / 5) * 5;
  const slot = (W - padL) / data.length;
  const bw = Math.max(2, Math.min(18, slot - 2));
  const y = (v: number) => padT + (H - padT - padB) * (1 - v / nice);
  const fmt = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const ticks = [0, nice / 2, nice];
  const every = Math.ceil(data.length / 6);
  return (
    <div className="barchart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${unit} per day`} onMouseLeave={() => setHover(undefined)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} className="grid" />
            <text x={padL - 6} y={y(t) + 4} className="axis" textAnchor="end">{t}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = padL + i * slot + (slot - bw) / 2;
          const h = H - padB - y(d.value);
          return (
            <g key={d.label} onMouseEnter={() => setHover(i)}>
              <rect x={padL + i * slot} y={padT} width={slot} height={H - padT - padB} fill="transparent" />
              {d.value > 0 && <path className={`bar ${hover === i ? 'hl' : ''}`} d={roundedTop(x, y(d.value), bw, h, Math.min(4, bw / 2))} />}
              {i % every === 0 && <text x={x + bw / 2} y={H - 6} className="axis" textAnchor="middle">{fmt(d.label)}</text>}
            </g>
          );
        })}
      </svg>
      {hover !== undefined && (
        <div className="tip" style={{ left: `${((padL + hover * slot + slot / 2) / W) * 100}%` }}>
          <b>{data[hover].value.toLocaleString()}</b> {unit}<br /><span className="muted">{fmt(data[hover].label)}</span>
        </div>
      )}
      <details className="small"><summary>Show as table</summary>
        <table className="progress-table"><tbody>{data.filter((d) => d.value).map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.value}</td></tr>)}</tbody></table>
      </details>
    </div>
  );
}

const roundedTop = (x: number, y: number, w: number, h: number, r: number) =>
  h <= r ? `M${x},${y + h}V${y}H${x + w}V${y + h}Z` : `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;

/* ───────────── Cipher stats ───────────── */

function CipherStats({ sum, range }: { sum: (k: string) => number; range: number }) {
  const [sortBy, setSortBy] = useState<'path' | 'giveup' | 'time' | 'hints'>('path');
  const rows = CIPHERS.flatMap((c) =>
    LEVELS.map((l) => {
      const solves = sum(`s_${c.id}_${l}`);
      const giveups = sum(`g_${c.id}_${l}`);
      const stars = sum(`t_${c.id}_${l}`);
      const tries = solves + giveups;
      const left = sum(`x_${c.id}_${l}`);
      const secs = sum(`ts_${c.id}_${l}`);
      const hints = sum(`h_${c.id}_${l}`) + sum(`r_${c.id}_${l}`);
      return {
        c, l, solves, giveups, left, secs, hints, tries,
        avgStars: solves ? stars / solves : 0,
        rate: tries ? giveups / tries : 0,
        avgSec: tries + left ? secs / (tries + left) : 0,
        hintRate: tries + left ? hints / (tries + left) : 0,
      };
    }),
  );
  const sorted =
    sortBy === 'giveup' ? [...rows].sort((a, b) => b.rate - a.rate || b.tries - a.tries)
    : sortBy === 'time' ? [...rows].sort((a, b) => b.avgSec - a.avgSec)
    : sortBy === 'hints' ? [...rows].sort((a, b) => b.hintRate - a.hintRate)
    : rows;
  const totalSecs = rows.reduce((s, r) => s + r.secs, 0);
  const hardest = [...rows].filter((r) => r.tries >= 5).sort((a, b) => b.rate - a.rate).slice(0, 3);

  return (
    <>
      {hardest.length > 0 && (
        <div className="card callout">
          <b>🔥 Hardest right now</b> (last {range} days, at least 5 tries):{' '}
          {hardest.map((r) => `${r.c.emoji} ${r.c.name} ${r.l} (${Math.round(r.rate * 100)}% gave up)`).join(' · ')}
        </div>
      )}
      <div className="card scroll-x">
        <div className="table-tools">
          <span className="small muted">Sort:</span>
          <button className={`chip ${sortBy === 'path' ? 'on' : ''}`} onClick={() => setSortBy('path')}>Learning path</button>
          <button className={`chip ${sortBy === 'giveup' ? 'on' : ''}`} onClick={() => setSortBy('giveup')}>Most give-ups</button>
          <button className={`chip ${sortBy === 'time' ? 'on' : ''}`} onClick={() => setSortBy('time')}>Slowest</button>
          <button className={`chip ${sortBy === 'hints' ? 'on' : ''}`} onClick={() => setSortBy('hints')}>Most hints</button>
          <span className="small muted">· {fmtDuration(totalSecs)} spent on puzzles</span>
        </div>
        <table className="progress-table admin-table">
          <thead><tr><th>Cipher</th><th>Level</th><th>Solved</th><th>Avg ★</th><th>Gave up</th><th>Give-up rate</th><th>Left unfinished</th><th>Hints / puzzle</th><th>Avg time</th><th>Total time</th></tr></thead>
          <tbody>
            {sorted.map((r) => (
              <tr key={r.c.id + r.l}>
                <td>{r.c.emoji} {r.c.name}</td>
                <td><span className={`pill lvl-${r.l}`}>{r.l}</span></td>
                <td>{r.solves}</td>
                <td>{r.solves ? r.avgStars.toFixed(1) : '–'}</td>
                <td>{r.giveups}</td>
                <td>
                  {r.tries ? (
                    <span className="rate"><span className="rate-bar" style={{ width: `${Math.max(2, r.rate * 100)}%` }} /> {Math.round(r.rate * 100)}%</span>
                  ) : <span className="muted">no data</span>}
                </td>
                <td>{r.left || '–'}</td>
                <td>{r.tries + r.left ? r.hintRate.toFixed(1) : '–'}</td>
                <td>{r.secs ? fmtDuration(r.avgSec) : '–'}</td>
                <td>{r.secs ? fmtDuration(r.secs) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small muted">A high give-up rate, lots of hints, a long average time or a low star average means kids find that level too hard. Consider easier challenge-set puzzles or better hints there. “Left unfinished” = moved on after 15+ seconds without solving.</p>
    </>
  );
}

/* ───────────── Users ───────────── */

function Users({ users, onChange }: { users: UserRow[]; onChange: () => void }) {
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState<{ uid: string; action: 'reset' | 'delete' }>();
  const [busy, setBusy] = useState(false);
  const list = users
    .filter((u) => (u.name + u.email).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (b.lastActive?.getTime() ?? 0) - (a.lastActive?.getTime() ?? 0));

  const act = async () => {
    if (!confirm) return;
    setBusy(true);
    const c = (await cloud())!;
    try {
      if (confirm.action === 'reset') await c.resetUser(confirm.uid);
      else await c.deleteUser(confirm.uid);
    } finally {
      setBusy(false);
      setConfirm(undefined);
      onChange();
    }
  };

  const downloadCsv = () => {
    const head = 'name,email,joined,last_active,time_on_site_minutes,points,solved,hints,badges,best_mock';
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = list.map((u) => [esc(u.name), esc(u.email), u.createdAt?.toISOString() ?? '', u.lastActive?.toISOString() ?? '', Math.round((u.totals.timeSec ?? 0) / 60), u.totals.points, u.totals.solved, u.totals.hints ?? 0, u.totals.badges, u.totals.bestMock].join(','));
    const url = URL.createObjectURL(new Blob([[head, ...lines].join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `codebusters-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const when = (d?: Date) => (d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: '2-digit' }) : '–');

  return (
    <div className="card scroll-x">
      <div className="table-tools">
        <input className="text-in search" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="small muted">{list.length} of {users.length}</span>
        <button className="btn small" onClick={downloadCsv} disabled={!list.length}>⬇ Download CSV</button>
      </div>
      {list.length === 0 ? (
        <p className="muted">No logged-in users yet. Users show up here after they press “Log in to save your progress”.</p>
      ) : (
        <table className="progress-table admin-table">
          <thead><tr><th>User</th><th>Joined</th><th>Last active</th><th>Time on site</th><th>Points</th><th>Solved</th><th>Hints</th><th>Badges</th><th>Best mock</th><th /></tr></thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.uid}>
                <td className="user-cell">
                  {u.photo ? <img className="avatar" src={u.photo} alt="" referrerPolicy="no-referrer" /> : <span className="avatar">{u.name?.[0] ?? '?'}</span>}
                  <span><b>{u.name}</b><br /><span className="small muted">{u.email}</span></span>
                </td>
                <td>{when(u.createdAt)}</td>
                <td>{when(u.lastActive)}</td>
                <td>{fmtDuration(u.totals.timeSec ?? 0)}</td>
                <td>{u.totals.points.toLocaleString()}</td>
                <td>{u.totals.solved}</td>
                <td>{u.totals.hints ?? 0}</td>
                <td>{u.totals.badges}</td>
                <td>{u.totals.bestMock || '–'}</td>
                <td className="row-actions">
                  {confirm?.uid === u.uid ? (
                    <span>
                      {confirm.action === 'reset' ? 'Erase their progress?' : 'Delete this user’s saved data?'}{' '}
                      <button className="btn small danger" disabled={busy} onClick={act}>Yes</button>{' '}
                      <button className="btn small" onClick={() => setConfirm(undefined)}>No</button>
                    </span>
                  ) : (
                    <>
                      <button className="btn small ghost" onClick={() => setConfirm({ uid: u.uid, action: 'reset' })}>Reset</button>
                      <button className="btn small ghost" onClick={() => setConfirm({ uid: u.uid, action: 'delete' })}>Delete</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="small muted">“Delete” removes the saved progress and profile from the database. The person can still log in again later.</p>
    </div>
  );
}

/* ───────────── Content tools ───────────── */

function Content() {
  const [reports, setReports] = useState<SetReport[]>();
  const run = useCallback(() => {
    setReports(undefined);
    clearSetCache();
    Promise.all(CIPHERS.map((c) => diagnoseSet(c.id))).then(setReports);
  }, []);
  useEffect(() => { run(); }, [run]);

  return (
    <>
      <div className="card">
        <h3>Challenge Sets sheet</h3>
        {GOOGLE_SHEET_ID ? (
          <p>
            <a className="btn" href={`https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}/edit`} target="_blank" rel="noreferrer">📝 Open the Google Sheet</a>{' '}
            <button className="btn ghost" onClick={run}>↻ Re-check sheet</button>
          </p>
        ) : (
          <p className="muted">
            No sheet connected. The site is using the 90 built-in puzzles. To connect one, upload <code>sheet-template/Codebusters-Challenge-Sets.xlsx</code> to
            Google Drive, save it as a Google Sheet, share it as “Anyone with the link → Viewer”, and paste its ID into <code>GOOGLE_SHEET_ID</code> in <code>src/config.ts</code>.
          </p>
        )}
      </div>
      <div className="card scroll-x">
        <table className="progress-table admin-table">
          <thead><tr><th>Tab</th><th>Source</th><th>Loaded</th><th>Problems</th><th /></tr></thead>
          <tbody>
            {CIPHERS.map((c) => {
              const r = reports?.find((x) => x.cipher === c.id);
              return (
                <tr key={c.id}>
                  <td>{c.emoji} {SHEET_TABS[c.id]}</td>
                  <td>{!r ? '…' : r.fromSheet ? '🟢 Google Sheet' : r.sheetError ? '🟠 Built-in (sheet failed)' : '⚪ Built-in'}</td>
                  <td>{r ? r.loaded : '…'}</td>
                  <td>
                    {r?.sheetError && <div className="small">⚠️ {r.sheetError}</div>}
                    {r && r.failed.length === 0 && !r.sheetError && <span className="small muted">All rows OK ✅</span>}
                    {r?.failed.map((f) => <div key={f.row} className="small">Row {f.row} (“{f.text.slice(0, 30)}”): {f.reason}</div>)}
                  </td>
                  <td><Link className="small" to={`/learn/${c.id}?tab=challenges`}>Preview →</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
