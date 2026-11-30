import { useMemo, useState } from 'react';
import { generate } from '../ciphers/generate';
import { ProblemCard } from '../components/ProblemCard';
import { randomSeed } from '../lib/rng';
import { bonusFor, mmss, useElapsed } from '../lib/useTimer';
import { useProgress } from '../lib/ProgressContext';

export function DrillPage() {
  const { progress, recordBonus, recordSolve } = useProgress();
  const [seed, setSeed] = useState<number>();
  const [start, setStart] = useState<number>();
  const [result, setResult] = useState<{ seconds: number; bonus: number }>();
  const elapsed = useElapsed(start, !result);
  const problem = useMemo(() => {
    if (seed === undefined) return undefined;
    const p = generate('aristocrat', 'medium', seed);
    return { ...p, id: `drill-${seed}`, title: 'Timed Aristocrat', given: undefined, hint: undefined, prompt: 'No hints! Crack it as fast as you can. The clock is ticking ⏱️' };
  }, [seed]);

  const begin = () => { setSeed(randomSeed()); setStart(Date.now()); setResult(undefined); };
  const live = bonusFor(elapsed);

  if (!problem) {
    return (
      <div className="page narrow">
        <h1>⏱️ Timed Aristocrat</h1>
        <div className="card">
          <p className="lead">Every Codebusters test starts with an <b>Aristocrat with no hint</b>. Solve it in under 10 minutes and you earn bonus points:</p>
          <div className="formula">Bonus = (600 − seconds) ÷ 5</div>
          <ul className="tips">
            <li>Solve in 2 minutes (120 s) → <b>96</b> bonus points</li>
            <li>Solve in 5 minutes (300 s) → <b>60</b> bonus points</li>
            <li>After 10 minutes there’s no bonus, but you can still finish!</li>
          </ul>
          {progress.bestBonus > 0 && <p>🏆 Your best: <b>{progress.bestBonus}</b> bonus points{progress.bestBonusSeconds ? ` (${mmss(progress.bestBonusSeconds)})` : ''}</p>}
          <button className="btn primary big" onClick={begin}>Start the clock! 🚀</button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className={`timer-bar ${elapsed >= 600 ? 'over' : elapsed >= 480 ? 'warn' : ''}`}>
        <span className="clock mono">{mmss(result ? result.seconds : elapsed)}</span>
        <span>Bonus if you finish now: <b>{result ? result.bonus : live}</b></span>
        <div className="timer-track"><div style={{ width: `${Math.min(100, ((result?.seconds ?? elapsed) / 600) * 100)}%` }} /></div>
        <button className="btn ghost small" onClick={() => { setSeed(undefined); setStart(undefined); }}>Quit</button>
      </div>
      {result && (
        <div className="card result">
          <h2>{result.bonus > 0 ? `🎉 ${result.bonus} bonus points!` : '✅ Solved!'}</h2>
          <p>You cracked it in <b>{mmss(result.seconds)}</b>. {result.bonus >= progress.bestBonus && result.bonus > 0 ? 'That’s a new personal best! 🏆' : ''}</p>
          <button className="btn primary big" onClick={begin}>Try another ⏱️</button>
        </div>
      )}
      <ProblemCard
        key={problem.id}
        problem={problem}
        noHelp
        startedAt={start}
        onSolved={(_, seconds, effort) => {
          const bonus = bonusFor(seconds);
          setResult({ seconds, bonus });
          recordBonus(bonus, seconds);
          recordSolve(problem, 3, effort);
        }}
      />
    </div>
  );
}
