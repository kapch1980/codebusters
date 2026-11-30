import { useEffect, useMemo, useState } from 'react';
import { generate } from '../ciphers/generate';
import { generateQuiz } from '../ciphers/quiz';
import type { CipherId, Level, Problem } from '../ciphers/types';
import { Solver } from '../components/Solver';
import { OFFICIAL_SAMPLE_URL } from '../config';
import { cipherInfo } from '../data/catalog';
import { emptyAnswer, fullAnswer, isComplete, isCorrect, type Answer } from '../lib/answers';
import { celebrate } from '../lib/celebrate';
import { makeRng, randomSeed, shuffle } from '../lib/rng';
import { bonusFor, mmss, useElapsed } from '../lib/useTimer';
import { useProgress } from '../lib/ProgressContext';

// Rules: 20 questions, 5–10 of them multiple choice / fill in the blank. 'quiz' = one of those.
type Slot = [CipherId, Level | 'quiz'];
const FULL: Slot[] = [
  ['atbash', 'quiz'], ['caesar', 'quiz'], ['baconian', 'quiz'], ['porta', 'quiz'], ['cryptarithm', 'quiz'], ['aristocrat', 'quiz'],
  ['atbash', 'medium'], ['caesar', 'easy'], ['caesar', 'hard'], ['baconian', 'medium'], ['baconian', 'hard'],
  ['porta', 'easy'], ['porta', 'medium'], ['cryptarithm', 'easy'], ['cryptarithm', 'medium'],
  ['aristocrat', 'easy'], ['aristocrat', 'medium'], ['aristocrat', 'hard'], ['aristocrat', 'hard'],
];
const MINI: Slot[] = [
  ['atbash', 'quiz'], ['baconian', 'quiz'], ['aristocrat', 'quiz'],
  ['atbash', 'easy'], ['caesar', 'easy'], ['baconian', 'easy'], ['porta', 'easy'], ['cryptarithm', 'easy'], ['aristocrat', 'easy'],
];

function buildTest(kind: 'full' | 'mini', seed: number): Problem[] {
  const rng = makeRng(seed);
  const timed = generate('aristocrat', kind === 'full' ? 'medium' : 'easy', seed);
  const first: Problem = { ...timed, id: `mock-timed-${seed}`, title: 'Timed Aristocrat (bonus!)', given: undefined, hint: undefined, prompt: 'No hints! Solve it in under 10 minutes for bonus points.' };
  const rest = (kind === 'full' ? FULL : MINI).map(([c, l], i) => (l === 'quiz' ? generateQuiz(c, seed + 1000 + i) : generate(c, l, seed + 1000 + i)));
  // Keep easier ciphers roughly first but mix a little, like a real test.
  return [first, ...shuffle(rng, rest).sort((a, b) => a.points - b.points)];
}

export function MockPage() {
  const { recordMock } = useProgress();
  const [kind, setKind] = useState<'full' | 'mini'>();
  const [seed] = useState(randomSeed);
  const [start, setStart] = useState<number>();
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [cur, setCur] = useState(0);
  const [timedAt, setTimedAt] = useState<number>();
  const [done, setDone] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const problems = useMemo(() => (kind ? buildTest(kind, seed) : []), [kind, seed]);
  const limit = kind === 'full' ? 40 * 60 : 20 * 60;
  const elapsed = useElapsed(start, !done);
  const left = Math.max(0, limit - elapsed);

  useEffect(() => { if (start && !done && left === 0) submit(); });

  const begin = (k: 'full' | 'mini') => {
    setKind(k);
    setAnswers(Array.from({ length: (k === 'full' ? FULL : MINI).length + 1 }, emptyAnswer));
    setStart(Date.now());
  };

  const setAnswer = (a: Answer) => {
    setAnswers((prev) => prev.map((x, i) => (i === cur ? a : x)));
    if (cur === 0 && timedAt === undefined && isComplete(problems[0], a) && isCorrect(problems[0], a)) {
      setTimedAt(Math.floor((Date.now() - start!) / 1000));
      celebrate('small');
    }
  };

  const results = problems.map((p, i) => ({ p, ok: !!answers[i] && isComplete(p, answers[i]) && isCorrect(p, answers[i]) }));
  const score = results.reduce((s, r) => s + (r.ok ? r.p.points : 0), 0);
  const max = problems.reduce((s, p) => s + p.points, 0);
  const bonus = timedAt !== undefined ? bonusFor(timedAt) : 0;

  function submit() {
    if (done) return;
    setDone(true);
    recordMock(score, max, bonus);
    if (score > max / 2) celebrate('big');
  }

  if (!kind) {
    return (
      <div className="page narrow">
        <h1>📝 Mock Test</h1>
        <div className="card">
          <p className="lead">Practice the real thing! Just like test day:</p>
          <ul className="tips">
            <li>Question 1 is a <b>timed Aristocrat</b> with no hint. Solve it in under 10 minutes for bonus points.</li>
            <li>Some questions are multiple choice or fill in the blank, just like the real test.</li>
            <li>No checking or hints during the test. You find out your score at the end.</li>
            <li>The reference tables (Atbash, Bacon, Porta) are allowed, just like on test day.</li>
            <li>Jump between questions any time. Skip the hard ones and come back!</li>
            <li>Want to see a real one? <a href={OFFICIAL_SAMPLE_URL} target="_blank" rel="noreferrer">📄 Official 2027 sample questions</a></li>
          </ul>
          <div className="choice">
            <button className="card choice-card" onClick={() => begin('mini')}>
              <span>🐣</span><b>Mini Test</b><small>10 questions · 20 minutes</small><small>Great for beginners</small>
            </button>
            <button className="card choice-card" onClick={() => begin('full')}>
              <span>🦅</span><b>Full Test</b><small>20 questions · 40 minutes</small><small>Real competition length</small>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="page narrow">
        <h1>📝 Test results</h1>
        <div className="card result">
          <div className="score-big">{score + bonus}<small> pts</small></div>
          <p>Test score <b>{score}</b> / {max} {bonus > 0 && <> + timing bonus <b>{bonus}</b></>} · Time used {mmss(Math.min(elapsed, limit))}</p>
          <p>{results.filter((r) => r.ok).length} of {problems.length} correct. {score > max / 2 ? 'Amazing work! 🏆' : 'Every test makes you stronger. Review below and try again! 💪'}</p>
        </div>
        <div className="review">
          {results.map(({ p, ok }, i) => (
            <details key={p.id} className={`card review-item ${ok ? 'ok' : 'no'}`}>
              <summary>
                <span>{ok ? '✅' : '❌'}</span> <b>Q{i + 1}</b> {cipherInfo(p.cipher).emoji} {p.title} <span className={`pill lvl-${p.level}`}>{p.level}</span>
                <span className="pts">{ok ? p.points : 0}/{p.points}</span>
              </summary>
              <Solver problem={p} answer={ok ? answers[i] : fullAnswer(p)} onChange={() => {}} readOnly tools={false} />
              {p.kind !== 'cryptarithm' && <p className="answer-line">“{p.plainText}”</p>}
              {p.explain && <p className="hint">🧠 {p.explain}</p>}
            </details>
          ))}
        </div>
        <div className="center"><button className="btn primary big" onClick={() => window.location.reload()}>Take another test</button></div>
      </div>
    );
  }

  const p = problems[cur];
  return (
    <div className="page">
      <div className={`timer-bar ${left < 120 ? 'over' : left < 300 ? 'warn' : ''}`}>
        <span className="clock mono">{mmss(left)}</span>
        <span className="small">{cur === 0 && timedAt === undefined && elapsed < 600 ? <>Bonus right now: <b>{bonusFor(elapsed)}</b></> : timedAt !== undefined ? <>⏱️ Bonus locked in: <b>{bonusFor(timedAt)}</b></> : 'time left'}</span>
        {confirm ? (
          <span className="confirm">Finish the test? <button className="btn primary small" onClick={submit}>Yes, submit</button> <button className="btn small" onClick={() => setConfirm(false)}>Not yet</button></span>
        ) : (
          <button className="btn small" onClick={() => setConfirm(true)}>Submit test</button>
        )}
      </div>
      <div className="qnav">
        {problems.map((q, i) => (
          <button key={q.id} className={`qchip ${i === cur ? 'on' : ''} ${isComplete(q, answers[i]) ? 'filled' : ''}`} onClick={() => setCur(i)} title={cipherInfo(q.cipher).name}>
            {i + 1}
          </button>
        ))}
      </div>
      <div className="card problem" style={{ ['--accent' as string]: cipherInfo(p.cipher).color }}>
        <div className="problem-head">
          <span className="emoji-badge">{cipherInfo(p.cipher).emoji}</span>
          <div>
            <h3>Question {cur + 1}: {p.title}</h3>
            <div className="pills"><span className="pill">{p.points} pts</span></div>
          </div>
        </div>
        <p className="prompt">{p.prompt}</p>
        {p.hintAlwaysShown && p.hint && <p className="hint">💡 {p.hint}</p>}
        <Solver problem={p} answer={answers[cur]} onChange={setAnswer} tools={p.cipher !== 'caesar'} />
        <div className="actions">
          <button className="btn" disabled={cur === 0} onClick={() => setCur(cur - 1)}>← Previous</button>
          <button className="btn primary" disabled={cur === problems.length - 1} onClick={() => setCur(cur + 1)}>Next →</button>
        </div>
      </div>
    </div>
  );
}
