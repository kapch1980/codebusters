import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { generate } from '../ciphers/generate';
import { LEVELS, type CipherId, type Level, type Problem } from '../ciphers/types';
import { PrintProblem } from '../components/PrintProblem';
import { CIPHERS, cipherInfo } from '../data/catalog';
import { randomSeed } from '../lib/rng';
import { loadChallengeSet } from '../lib/sheets';

export function PrintPage() {
  const [params, setParams] = useSearchParams();
  const set = params.get('set') as CipherId | null;
  const c = (params.get('c') ?? 'atbash') as CipherId | 'mix';
  const level = (params.get('l') ?? 'easy') as Level;
  const count = Math.min(12, Math.max(1, Number(params.get('n') ?? 4)));
  const seed = Number(params.get('seed') ?? 0) || undefined;
  const seeds = params.get('seeds')?.split(',').map(Number).filter(Boolean);
  const withKey = params.get('key') !== '0';
  const [setProblems, setSetProblems] = useState<Problem[]>();

  useEffect(() => {
    if (!seed && !seeds && !set) setParams((p) => { p.set('seed', String(randomSeed())); return p; }, { replace: true });
  }, [seed, seeds, set, setParams]);
  useEffect(() => { if (set) loadChallengeSet(set).then((d) => setSetProblems(d.problems)); }, [set]);

  const problems = useMemo<Problem[]>(() => {
    if (set) return setProblems ?? [];
    const list = seeds ?? Array.from({ length: count }, (_, i) => (seed ?? 1) + i * 7919);
    return list.map((s, i) => {
      const cipher = c === 'mix' ? CIPHERS[i % CIPHERS.length].id : c;
      return generate(cipher, level, s);
    });
  }, [set, setProblems, seeds, count, seed, c, level]);

  const update = (k: string, v: string) => setParams((p) => { p.set(k, v); p.delete('seeds'); p.delete('set'); if (!p.get('seed')) p.set('seed', String(randomSeed())); return p; }, { replace: true });
  const title = set ? `${cipherInfo(set).name} Challenge Set` : seeds?.length === 1 ? `${cipherInfo(problems[0]?.cipher ?? 'atbash').name} Puzzle` : `${c === 'mix' ? 'Mixed' : cipherInfo(c).name} Practice · ${level[0].toUpperCase() + level.slice(1)}`;

  return (
    <div className="page print-page">
      <div className="card no-print print-controls">
        <h1>🖨️ Printable worksheet</h1>
        <p className="muted">Pick what you want, then print it or choose <b>“Save as PDF”</b> in the print window to download it.</p>
        <div className="form-row">
          <label>Cipher
            <select value={set ? '' : c} onChange={(e) => update('c', e.target.value)}>
              {set && <option value="">{cipherInfo(set).name} challenge set</option>}
              {CIPHERS.map((x) => <option key={x.id} value={x.id}>{x.emoji} {x.name}</option>)}
              <option value="mix">🎲 Mix of everything</option>
            </select>
          </label>
          <label>Level
            <select value={level} onChange={(e) => update('l', e.target.value)} disabled={!!set}>
              {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <label>Puzzles
            <select value={seeds ? seeds.length : count} onChange={(e) => update('n', e.target.value)} disabled={!!set}>
              {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={withKey} onChange={(e) => setParams((p) => { p.set('key', e.target.checked ? '1' : '0'); return p; }, { replace: true })} /> Answer key on last page</label>
        </div>
        <div className="actions">
          <button className="btn primary big" onClick={() => window.print()}>🖨️ Print or Save as PDF</button>
          {!set && <button className="btn" onClick={() => update('seed', String(randomSeed()))}>🎲 New puzzles</button>}
          <Link className="btn ghost" to="/reference">📋 Print the reference sheet</Link>
        </div>
      </div>

      <div className="sheet">
        <div className="sheet-head">
          <div>
            <h2>{title}</h2>
            <small>Codebusters Academy</small>
          </div>
          <div className="name-lines">
            <span>Name: ____________________</span>
            <span>Date: ____________</span>
          </div>
        </div>
        {problems.map((p, i) => <PrintProblem key={p.id + i} problem={p} n={i + 1} />)}
      </div>

      {withKey && problems.length > 0 && (
        <div className="sheet answer-key">
          <h2>🔑 Answer key</h2>
          <ol>
            {problems.map((p, i) => (
              <li key={p.id + i}><b>{p.title}:</b> <span className="mono">{p.plainText}</span></li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
