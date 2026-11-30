import { useMemo, useState } from 'react';
import { generateQuiz } from '../ciphers/quiz';
import type { CipherId } from '../ciphers/types';
import { randomSeed } from '../lib/rng';
import { useProgress } from '../lib/ProgressContext';
import { ProblemCard } from './ProblemCard';

const ROUND = 5;

/** A round of 5 quick multiple-choice / fill-in-the-blank questions. */
export function QuizRound({ ciphers }: { ciphers: CipherId[] }) {
  const { recordSolve, recordGiveUp, recordAbandon } = useProgress();
  const [seed, setSeed] = useState(randomSeed);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const questions = useMemo(() => {
    const out = [];
    const seen = new Set<string>();
    for (let k = 0; out.length < ROUND && k < 60; k++) {
      const q = generateQuiz(ciphers[(k + seed) % ciphers.length], seed + k * 101);
      if (!seen.has(q.prompt)) { seen.add(q.prompt); out.push(q); }
    }
    return out;
  }, [ciphers, seed]);

  const done = results.length >= questions.length;
  const right = results.filter(Boolean).length;

  if (done) {
    return (
      <div className="card result">
        <h2>{right === questions.length ? '🏆 Perfect round!' : right >= 3 ? '🎉 Great job!' : '💪 Good practice!'}</h2>
        <p>You got <b>{right}</b> of {questions.length} on the first try.</p>
        <button className="btn primary big" onClick={() => { setSeed(randomSeed()); setI(0); setResults([]); }}>Another round ⚡</button>
      </div>
    );
  }
  const q = questions[i];
  return (
    <div>
      <div className="quiz-progress" aria-label={`Question ${i + 1} of ${questions.length}`}>
        {questions.map((_, k) => <span key={k} className={`${results[k] ? 'ok' : ''} ${k === i ? 'cur' : ''}`} />)}
      </div>
      <ProblemCard
        key={q.id}
        problem={q}
        onSolved={(stars, _s, effort) => { recordSolve(q, stars, effort); setResults((r) => { const n = [...r]; n[i] = stars === 3; return n; }); }}
        onGaveUp={(effort) => recordGiveUp(q, effort)}
        onAbandon={(effort) => recordAbandon(q, effort)}
        onNext={() => { if (results[i] === undefined) setResults((r) => { const n = [...r]; n[i] = false; return n; }); setI((x) => Math.min(x + 1, questions.length)); if (i + 1 >= questions.length) setResults((r) => { const n = [...r]; while (n.length < questions.length) n.push(false); return n; }); }}
      />
    </div>
  );
}
