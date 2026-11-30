import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { generate } from '../ciphers/generate';
import { porta } from '../ciphers/porta';
import { atbash, caesarEncode, substitute } from '../ciphers/simple';
import { baconEncode } from '../ciphers/baconian';
import { derangement } from '../ciphers/generate';
import { LEVELS, type CipherId, type Level, type Problem } from '../ciphers/types';
import { ProblemCard } from '../components/ProblemCard';
import { QuizRound } from '../components/QuizRound';
import { Video, VideoPlaceholder } from '../components/Video';
import { SOLVES_TO_UNLOCK } from '../config';
import { CIPHERS, cipherInfo, type CipherInfo } from '../data/catalog';
import { makeRng, randomSeed } from '../lib/rng';
import { levelKey } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { loadChallengeSet } from '../lib/sheets';
import { challengeGroups, isOpen } from '../lib/challengeUnlock';

type Tab = 'learn' | 'practice' | 'quiz' | 'challenges';

export function CipherPage() {
  const { cipher } = useParams();
  const [params, setParams] = useSearchParams();
  const info = CIPHERS.find((c) => c.id === cipher);
  if (!info) return <Navigate to="/" replace />;
  const tab = (params.get('tab') as Tab) || 'learn';
  const setTab = (t: Tab) => setParams({ tab: t }, { replace: true });
  const i = CIPHERS.indexOf(info);

  return (
    <div className="page" style={{ ['--accent' as string]: info.color }}>
      <div className="cipher-head">
        <span className="big-emoji">{info.emoji}</span>
        <div>
          <div className="small muted">Mission {i + 1} of {CIPHERS.length} · {info.points}</div>
          <h1>{info.name}</h1>
          <p className="lead">{info.tagline}</p>
        </div>
      </div>
      <div className="tabs no-print" role="tablist">
        {(['learn', 'practice', 'quiz', 'challenges'] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
            {{ learn: '📖 Learn', practice: '🧩 Practice', quiz: '⚡ Quick Quiz', challenges: '🏆 Challenge Sets' }[t]}
          </button>
        ))}
        <Link to={`/print?c=${info.id}`} className="tab-link">🖨️ Print worksheet</Link>
      </div>
      {tab === 'learn' && <Learn info={info} onPractice={() => setTab('practice')} />}
      {tab === 'practice' && <Practice cipher={info.id} />}
      {tab === 'quiz' && <QuizRound key={info.id} ciphers={[info.id]} />}
      {tab === 'challenges' && <Challenges cipher={info.id} />}
      <div className="next-prev no-print">
        {i > 0 && <Link to={`/learn/${CIPHERS[i - 1].id}`}>← {CIPHERS[i - 1].emoji} {CIPHERS[i - 1].name}</Link>}
        <span />
        {i < CIPHERS.length - 1 && <Link to={`/learn/${CIPHERS[i + 1].id}`}>{CIPHERS[i + 1].emoji} {CIPHERS[i + 1].name} →</Link>}
      </div>
    </div>
  );
}

function Learn({ info, onPractice }: { info: CipherInfo; onPractice: () => void }) {
  return (
    <div className="learn">
      <div className="learn-top">
        <span className="muted">Read the lesson and watch a video below, or jump straight in.</span>
        <button className="btn primary big" onClick={onPractice}>I’m ready, let’s practice! 🧩</button>
      </div>
      <div className="learn-grid">
        <div className="card">
          <h2>What is it?</h2>
          <p>{info.what}</p>
          <h3>How to decode</h3>
          <ol className="steps">{info.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <div className="example">
            <div><small>Secret</small><b className="mono">{info.example.cipher}</b></div>
            <span className="arrow">→</span>
            <div><small>Message</small><b className="mono">{info.example.plain}</b></div>
          </div>
          <p className="small muted">{info.example.note}</p>
        </div>
        <div className="card">
          <h2>🧪 Try it yourself</h2>
          <TryIt cipher={info.id} />
          <h3>🧠 Pro tips</h3>
          <ul className="tips">{info.tips.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
      <h2>🎬 Watch & learn</h2>
      <div className="videos">
        {info.videos.map((v) => <Video key={v.id} video={v} />)}
        {info.videos.length < 2 && <VideoPlaceholder />}
      </div>
      <div className="center">
        <button className="btn primary big" onClick={onPractice}>I’m ready, let’s practice! 🧩</button>
      </div>
    </div>
  );
}

function TryIt({ cipher }: { cipher: CipherId }) {
  const [text, setText] = useState('MEET ME AT RECESS');
  const [shift, setShift] = useState(3);
  const [key, setKey] = useState('KEY');
  const aristoMap = useMemo(() => derangement(makeRng(42)), []);
  if (cipher === 'cryptarithm') {
    return (
      <div className="tryit">
        <p>Each letter is a digit. Can you see why M must be 1?</p>
        <pre className="mono crypt-demo">{'   S E N D      9 5 6 7\n + M O R E    + 1 0 8 5\n ---------    ---------\n M O N E Y    1 0 6 5 2'}</pre>
      </div>
    );
  }
  const out =
    cipher === 'atbash' ? atbash(text)
    : cipher === 'caesar' ? caesarEncode(text, shift)
    : cipher === 'porta' ? porta(text, key || 'A')
    : cipher === 'aristocrat' ? substitute(text.toUpperCase(), aristoMap)
    : baconEncode(text).join(' ');
  return (
    <div className="tryit">
      <label>Type a secret message:
        <input className="text-in" value={text} maxLength={cipher === 'baconian' ? 12 : 60} onChange={(e) => setText(e.target.value.toUpperCase())} />
      </label>
      {cipher === 'caesar' && <label>Shift: <b>{shift}</b><input type="range" min={1} max={25} value={shift} onChange={(e) => setShift(+e.target.value)} /></label>}
      {cipher === 'porta' && <label>Keyword:<input className="text-in" value={key} maxLength={10} onChange={(e) => setKey(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))} /></label>}
      <div className="tryit-out mono">{out || '…'}</div>
      <p className="small muted">Share it with a friend and see if they can crack it!</p>
    </div>
  );
}

function Practice({ cipher }: { cipher: CipherId }) {
  const { progress, recordSolve, recordGiveUp, recordAbandon } = useProgress();
  const [params, setParams] = useSearchParams();
  const unlocked = (l: Level) => {
    if (progress.unlockAll || l === 'easy') return true;
    const prev = LEVELS[LEVELS.indexOf(l) - 1];
    return (progress.solved[levelKey(cipher, prev)] ?? 0) >= SOLVES_TO_UNLOCK;
  };
  const level = (LEVELS.includes(params.get('level') as Level) ? params.get('level') : 'easy') as Level;
  const [seed, setSeed] = useState(randomSeed);
  const problem = useMemo(() => generate(cipher, level, seed), [cipher, level, seed]);
  const setLevel = (l: Level) => { setParams({ tab: 'practice', level: l }, { replace: true }); setSeed(randomSeed()); };
  const [streakInRow, setStreakInRow] = useState(0);

  return (
    <div>
      <div className="levels no-print">
        {LEVELS.map((l) => {
          const n = progress.solved[levelKey(cipher, l)] ?? 0;
          const ok = unlocked(l);
          return (
            <button key={l} className={`level ${l === level ? 'on' : ''} lvl-${l}`} disabled={!ok} onClick={() => setLevel(l)}>
              <b>{ok ? '' : '🔒 '}{l[0].toUpperCase() + l.slice(1)}</b>
              <small>{ok ? `${n} solved · ⭐ ${progress.stars[levelKey(cipher, l)] ?? 0}` : `Solve ${SOLVES_TO_UNLOCK} ${LEVELS[LEVELS.indexOf(l) - 1]} to unlock`}</small>
            </button>
          );
        })}
      </div>
      {streakInRow >= 2 && <p className="combo">🔥 {streakInRow} in a row! {streakInRow >= SOLVES_TO_UNLOCK && level !== 'hard' && 'Ready to try the next level?'}</p>}
      <ProblemCard
        key={problem.id}
        problem={problem}
        printHref={`/print?c=${cipher}&l=${level}&seeds=${seed}`}
        onSolved={(stars, _s, effort) => { recordSolve(problem, stars, effort); setStreakInRow((s) => s + 1); }}
        onGaveUp={(effort) => { recordGiveUp(problem, effort); setStreakInRow(0); }}
        onAbandon={(effort) => recordAbandon(problem, effort)}
        onNext={() => setSeed(randomSeed())}
      />
      <p className="center small muted no-print">
        Stuck? <button className="linkish" onClick={() => setSeed(randomSeed())}>Skip to a different puzzle</button> · <Link to={`/learn/${cipher}`}>Back to the lesson</Link>
      </p>
    </div>
  );
}

function Challenges({ cipher }: { cipher: CipherId }) {
  const { progress, recordSolve, recordGiveUp, recordAbandon } = useProgress();
  const [data, setData] = useState<{ problems: Problem[]; fromSheet: boolean }>();
  const [open, setOpen] = useState<number>();
  useEffect(() => { loadChallengeSet(cipher).then(setData); setOpen(undefined); }, [cipher]);
  const groups = useMemo(
    () => (data ? challengeGroups(cipher, data.problems, progress.solvedIds, progress.unlockAll) : []),
    [cipher, data, progress.solvedIds, progress.unlockAll],
  );
  if (!data) return <p className="muted">Loading challenge sets…</p>;
  const info = cipherInfo(cipher);
  const p = open !== undefined ? data.problems[open] : undefined;
  const nextOpen = open !== undefined && open < data.problems.length - 1 && isOpen(groups, open + 1) ? open + 1 : undefined;
  return (
    <div>
      <p className="muted">
        Hand-picked {info.name} puzzles{data.fromSheet ? ' from our challenge sheet' : ''}. Solve every open puzzle in a level to unlock the next {groups[0]?.batch ?? 10}.{' '}
        <Link to={`/print?set=${cipher}`}>🖨️ Print this set</Link>
      </p>
      {groups.map((g) => {
        const left = g.items.length - g.open;
        return (
          <section key={g.level} className="challenge-level">
            <h3>
              <span className="cap">{g.level}</span> <small className="muted">{g.solved} of {g.items.length} solved</small>
            </h3>
            <div className="challenge-list">
              {g.items.slice(0, g.open).map(({ problem: q, index: i, solved }) => (
                <button key={q.id} className={`challenge ${open === i ? 'on' : ''} lvl-${q.level}`} onClick={() => setOpen(i)}>
                  <span>{solved ? '✅' : '🔐'}</span>
                  <b>#{i + 1}</b>
                </button>
              ))}
              {left > 0 && (
                <div className="challenge locked" title="Solve the open puzzles to unlock more">
                  <span>🔒</span>
                  <b>+{Math.min(g.batch, left)} more</b>
                  <small>solve {g.open - g.solved} more</small>
                </div>
              )}
            </div>
          </section>
        );
      })}
      {p && (
        <ProblemCard
          key={p.id}
          problem={p}
          onSolved={(stars, _s, effort) => recordSolve(p, stars, effort)}
          onGaveUp={(effort) => recordGiveUp(p, effort)}
          onAbandon={(effort) => recordAbandon(p, effort)}
          onNext={nextOpen !== undefined ? () => setOpen(nextOpen) : undefined}
        />
      )}
    </div>
  );
}
