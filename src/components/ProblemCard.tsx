import { useEffect, useRef, useState } from 'react';
import type { Effort } from '../lib/ProgressContext';
import { Link } from 'react-router-dom';
import type { Problem } from '../ciphers/types';
import { cellToReveal, emptyAnswer, fullAnswer, isComplete, isCorrect, wrongCells, type Answer } from '../lib/answers';
import { celebrate } from '../lib/celebrate';
import { cipherInfo } from '../data/catalog';
import { ReportButton } from './ReportButton';
import { Solver } from './Solver';
import { useProgress } from '../lib/ProgressContext';

const PRAISE = ['Brilliant!', 'Code cracked!', 'Awesome work, agent!', 'You did it!', 'Super sleuth!', 'Nailed it!'];

export const starsFor = (reveals: number, wrongChecks: number) => Math.max(1, 3 - reveals - (wrongChecks >= 3 ? 1 : 0));

interface Props {
  problem: Problem;
  onSolved?: (stars: number, seconds: number, effort: Effort) => void;
  onGaveUp?: (effort: Effort) => void;
  /** Called if the kid leaves (next puzzle, other page) after working on it 15s+ without finishing. */
  onAbandon?: (effort: Effort) => void;
  onNext?: () => void;
  printHref?: string;
  /** Drill mode: no reveals, no hints. */
  noHelp?: boolean;
  startedAt?: number;
}

export function ProblemCard({ problem, onSolved, onGaveUp, onAbandon, onNext, printHref, noHelp, startedAt }: Props) {
  const { cloudEnabled, user, signIn } = useProgress();
  const [answer, setAnswer] = useState<Answer>(emptyAnswer);
  const [wrong, setWrong] = useState<Set<string>>();
  const [reveals, setReveals] = useState(0);
  const [wrongChecks, setWrongChecks] = useState(0);
  const [status, setStatus] = useState<'solving' | 'solved' | 'gaveup'>('solving');
  const [showHint, setShowHint] = useState(!!problem.hintAlwaysShown);
  const [message, setMessage] = useState<string>();
  const start = useRef(startedAt ?? Date.now());
  const hintUsed = useRef(false);
  const statusRef = useRef(status);
  statusRef.current = status;
  const revealsRef = useRef(0);
  revealsRef.current = reveals;
  /** Seconds on this puzzle, capped at 30 min so a forgotten tab doesn't skew the stats. */
  const effort = (revealCount = revealsRef.current): Effort => ({
    seconds: Math.min(1800, Math.round((Date.now() - start.current) / 1000)),
    hint: hintUsed.current,
    reveals: revealCount,
  });
  const abandonRef = useRef(onAbandon);
  abandonRef.current = onAbandon;
  useEffect(
    () => () => {
      // Unmounting while still working on it = left unfinished.
      const e = effort();
      if (statusRef.current === 'solving' && e.seconds >= 15) abandonRef.current?.(e);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const info = cipherInfo(problem.cipher);

  const finish = (a: Answer, revealCount: number) => {
    if (status !== 'solving') return;
    if (isComplete(problem, a) && isCorrect(problem, a)) {
      setStatus('solved');
      setWrong(undefined);
      const stars = starsFor(revealCount, wrongChecks);
      setMessage(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
      celebrate(stars === 3 ? 'big' : 'small');
      onSolved?.(stars, Math.round((Date.now() - start.current) / 1000), effort(revealCount));
    }
  };

  const quiz = problem.kind === 'choice' || problem.kind === 'blank';

  const change = (a: Answer) => {
    setAnswer(a);
    if (problem.kind === 'choice' && status === 'solving' && !isCorrect(problem, a)) {
      // Multiple choice: instant feedback, and a wrong pick costs a star.
      setWrong(new Set(['answer']));
      setWrongChecks((n) => n + 3);
      setMessage('Not quite. Try another answer! 🤔');
      return;
    }
    if (wrong) setWrong(wrongCells(problem, a)); // live-clear red marks as they fix things
    if (problem.kind === 'blank') return; // fill-in-the-blank waits for Check
    finish(a, reveals);
  };

  useEffect(() => {
    // Some puzzles (lots of givens) might already be solved.
    finish(answer, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const check = () => {
    if (problem.kind === 'blank') {
      if (isCorrect(problem, answer)) return finish(answer, reveals);
      setWrong(new Set(['answer']));
      setWrongChecks((n) => n + 3);
      setMessage('Not quite. Check your work and try again! 🤔');
      return;
    }
    const w = wrongCells(problem, answer);
    setWrong(w);
    if (w.size) {
      setWrongChecks((n) => n + 1);
      setMessage(`${w.size} ${w.size === 1 ? 'box needs' : 'boxes need'} another look (in red). Keep going!`);
    } else if (!isComplete(problem, answer)) {
      setMessage('Everything so far is right! Keep filling in the blanks. 👍');
    } else if (problem.kind === 'cryptarithm') {
      setMessage('Hmm, the math doesn’t add up yet. Check each column.');
    }
  };

  const reveal = () => {
    const r = cellToReveal(problem, answer);
    if (!r) return;
    const a = { ...answer, cells: { ...answer.cells, [r[0]]: r[1] } };
    setReveals((n) => n + 1);
    setAnswer(a);
    if (wrong) setWrong(wrongCells(problem, a));
    finish(a, reveals + 1);
  };

  const giveUp = () => {
    setAnswer(fullAnswer(problem));
    setStatus('gaveup');
    onGaveUp?.(effort());
    setWrong(undefined);
    setMessage('Here’s the answer. Study it, then try a new one. You’ve got this!');
  };

  const stars = starsFor(reveals, wrongChecks);

  return (
    <div className={`card problem ${status}`} style={{ ['--accent' as string]: info.color }}>
      <div className="problem-head">
        <span className="emoji-badge">{info.emoji}</span>
        <div>
          <h3>{problem.title}</h3>
          <div className="pills">
            <span className={`pill lvl-${problem.level}`}>{problem.level}</span>
            <span className="pill">{problem.points} pts</span>
            {problem.source === 'sheet' && <span className="pill">Challenge set</span>}
          </div>
        </div>
        {status === 'solving' && !noHelp && (
          <div className="stars-live" title="Stars you'll earn: reveals and lots of wrong checks cost stars">
            {'★'.repeat(stars)}<span className="dim">{'★'.repeat(3 - stars)}</span>
          </div>
        )}
      </div>
      <p className={`prompt ${quiz ? 'quiz-q' : ''}`}>{problem.prompt}</p>
      {problem.hint && !noHelp && (showHint ? <p className="hint">💡 {problem.hint}</p> : null)}

      <Solver problem={problem} answer={answer} onChange={change} wrong={wrong} readOnly={status !== 'solving'} onSubmit={check} />

      {message && <div className={`msg ${status}`}>{message}</div>}

      {status === 'solved' && (
        <div className="win">
          <div className="win-stars">{'★'.repeat(stars)}<span className="dim">{'★'.repeat(3 - stars)}</span></div>
          {!quiz && <p className="answer-line">“{problem.plainText}”</p>}
          {cloudEnabled && !user && (
            <p className="small muted no-print">
              <button className="linkish" onClick={signIn}>💾 Log in to save your progress</button> (optional)
            </p>
          )}
        </div>
      )}
      {status === 'gaveup' && problem.kind !== 'cryptarithm' && <p className="answer-line">{quiz ? 'Answer: ' : ''}“{problem.plainText}”</p>}
      {status !== 'solving' && problem.explain && <p className="hint">🧠 {problem.explain}</p>}

      <div className="actions">
        {status === 'solving' ? (
          <>
            {problem.kind !== 'choice' && <button className="btn primary" onClick={check}>✅ Check</button>}
            {!noHelp && problem.hint && !showHint && <button className="btn" onClick={() => { hintUsed.current = true; setShowHint(true); }}>💡 Hint</button>}
            {!noHelp && !quiz && <button className="btn" onClick={reveal} title="Costs a star">🔍 Reveal a letter</button>}
            {!noHelp && <button className="btn ghost" onClick={giveUp}>🏳️ Show answer</button>}
          </>
        ) : (
          onNext && <button className="btn primary big" onClick={onNext}>Next puzzle →</button>
        )}
        {printHref && <Link className="btn ghost" to={printHref}>🖨️ Print</Link>}
      </div>
      <div className="report-row no-print"><ReportButton problem={problem} className="linkish small muted" /></div>
    </div>
  );
}
