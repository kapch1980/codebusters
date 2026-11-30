import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { HALF_A } from '../ciphers/baconian';
import { lettersIn } from '../ciphers/cryptarithm';
import type { Problem } from '../ciphers/types';
import { duplicatePlain, givenCells, type Answer } from '../lib/answers';
import { frequencies, isLetter, lettersOnly } from '../lib/text';
import { AtbashTable, BaconTable, CaesarWheel, PortaTable } from './Tables';

export interface SolverProps {
  problem: Problem;
  answer: Answer;
  onChange: (a: Answer) => void;
  wrong?: Set<string>;
  readOnly?: boolean;
  /** Show helper tables (Atbash/Porta/Bacon/shift wheel). Off in the mock test. */
  tools?: boolean;
  /** Enter key in a fill-in-the-blank. */
  onSubmit?: () => void;
}

/** Keeps a list of inputs so typing a letter jumps to the next box. */
function useFocusChain() {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const move = (from: number, dir: 1 | -1, emptyOnly = false) => {
    const ok = (el: HTMLInputElement | null) => !!el && !el.disabled && (!emptyOnly || !el.value);
    for (let i = from + dir; i >= 0 && i < refs.current.length; i += dir) {
      const el = refs.current[i];
      if (ok(el)) { el!.focus(); el!.select(); return; }
    }
    if (emptyOnly) move(from, dir); // nothing empty ahead: just go to the next box
  };
  /** After typing: jump to the next empty box (wrapping around). `key` = boxes that are about to be filled. */
  const advance = (from: number, key?: string) => {
    const els = refs.current;
    for (let k = 1; k < els.length; k++) {
      const el = els[(from + k) % els.length];
      if (el && !el.disabled && !el.value && (key === undefined || el.dataset.key !== key)) { el.focus(); el.select(); return; }
    }
    move(from, 1);
  };
  const reg = (i: number) => (el: HTMLInputElement | null) => {
    refs.current[i] = el;
  };
  const onKey = (i: number, empty: boolean) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && empty) { e.preventDefault(); move(i, -1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); move(i, 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); move(i, -1); }
  };
  return { reg, move, advance, onKey };
}

const lastLetter = (v: string) => v.toUpperCase().replace(/[^A-Z]/g, '').slice(-1);
const lastDigit = (v: string) => v.replace(/[^0-9]/g, '').slice(-1);

export function Solver(props: SolverProps) {
  switch (props.problem.kind) {
    case 'substitution':
      return <SubstitutionSolver {...props} />;
    case 'perLetter':
      return <PerLetterSolver {...props} />;
    case 'baconian':
      return <BaconianSolver {...props} />;
    case 'cryptarithm':
      return <CryptarithmSolver {...props} />;
    case 'choice':
      return <ChoiceSolver {...props} />;
    case 'blank':
      return <BlankSolver {...props} />;
  }
}

/* ───────────────────────── Quiz: multiple choice & fill in the blank ───────────────────────── */

function ChoiceSolver({ problem, answer, onChange, wrong, readOnly }: SolverProps) {
  const picked = answer.cells.answer;
  const correct = String(problem.options!.indexOf(problem.plainText));
  return (
    <div className="solver choices">
      {problem.options!.map((o, i) => {
        const k = String(i);
        const cls = ['choice-opt', picked === k && 'on', picked === k && wrong?.has('answer') && 'wrong', readOnly && k === correct && 'right'].filter(Boolean).join(' ');
        return (
          <button key={i} className={cls} disabled={readOnly} onClick={() => onChange({ ...answer, cells: { answer: k } })}>
            <span className="opt-letter">{'ABCD'[i]}</span> {o}
          </button>
        );
      })}
    </div>
  );
}

function BlankSolver({ problem, answer, onChange, wrong, readOnly, onSubmit }: SolverProps) {
  const v = answer.cells.answer ?? '';
  const numeric = /^\d+$/.test(problem.plainText);
  return (
    <div className="solver">
      <input
        className={`text-in blank-in ${wrong?.has('answer') ? 'wrong' : ''}`}
        value={v}
        disabled={readOnly}
        inputMode={numeric ? 'numeric' : 'text'}
        autoCapitalize="characters"
        autoComplete="off"
        placeholder="Type your answer"
        aria-label="Your answer"
        maxLength={30}
        onKeyDown={(e) => { if (e.key === 'Enter') onSubmit?.(); }}
        onChange={(e) => onChange({ ...answer, cells: { answer: e.target.value.toUpperCase() } })}
      />
    </div>
  );
}

/* ───────────────────────── Substitution (Atbash, Caesar, Aristocrat) ───────────────────────── */

function SubstitutionSolver({ problem, answer, onChange, wrong, readOnly, tools = true }: SolverProps) {
  const given = useMemo(() => givenCells(problem), [problem]);
  const [active, setActive] = useState<string>();
  const main = useFocusChain();
  const table = useFocusChain();
  const dup = problem.cipher === 'aristocrat' ? duplicatePlain(answer, given) : new Set<string>();
  const freq = useMemo(() => frequencies(problem.cipherText), [problem.cipherText]);
  const present = Object.keys(freq).filter((c) => freq[c] > 0);

  const set = (c: string, v: string) => onChange({ ...answer, cells: { ...answer.cells, [c]: v } });
  const valueOf = (c: string) => given[c] ?? answer.cells[c] ?? '';

  let n = 0;
  const words = problem.cipherText.split(' ');
  return (
    <div className="solver">
      <div className="cipher-text" aria-label="Cipher text with answer boxes">
        {words.map((w, wi) => (
          <div className="word" key={wi}>
            {w.split('').map((c, ci) => {
              if (!isLetter(c)) return <div className="cell punct" key={ci}><span className="ct">{c}</span><span className="pt">{c}</span></div>;
              const i = n++;
              const v = valueOf(c);
              const cls = ['cell', active === c && 'same', wrong?.has(c) && 'wrong', c in given && 'given', v && dup.has(v) && 'dup'].filter(Boolean).join(' ');
              return (
                <div className={cls} key={ci}>
                  <span className="ct">{c}</span>
                  <input
                    ref={main.reg(i)}
                    data-key={c}
                    className="pt"
                    value={v}
                    disabled={readOnly || c in given}
                    inputMode="text"
                    autoCapitalize="characters"
                    autoComplete="off"
                    aria-label={`Plain letter for cipher ${c}`}
                    onFocus={(e) => { setActive(c); e.target.select(); }}
                    onBlur={() => setActive(undefined)}
                    onKeyDown={main.onKey(i, !v)}
                    onChange={(e) => {
                      const L = lastLetter(e.target.value);
                      set(c, L);
                      if (L) main.advance(i, c);
                    }}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <details className="tool" open={problem.cipher === 'aristocrat' || (problem.cipher === 'caesar' && problem.level === 'hard')}>
        <summary>🔤 Letter counts & replacement table</summary>
        <div className="scroll-x">
          <table className="rep-table mono">
            <tbody>
              <tr><th>Cipher</th>{present.map((c) => <td key={c} className={active === c ? 'same' : ''}>{c}</td>)}</tr>
              <tr><th>Count</th>{present.map((c) => <td key={c} className="muted">{freq[c]}</td>)}</tr>
              <tr>
                <th>Plain</th>
                {present.map((c, i) => {
                  const v = valueOf(c);
                  return (
                    <td key={c} className={[wrong?.has(c) && 'wrong', c in given && 'given', v && dup.has(v) && 'dup'].filter(Boolean).join(' ')}>
                      <input
                        ref={table.reg(i)}
                        data-key={c}
                        value={v}
                        disabled={readOnly || c in given}
                        aria-label={`Plain letter for cipher ${c}`}
                        onFocus={(e) => { setActive(c); e.target.select(); }}
                        onBlur={() => setActive(undefined)}
                        onKeyDown={table.onKey(i, !v)}
                        onChange={(e) => {
                          const L = lastLetter(e.target.value);
                          set(c, L);
                          if (L) table.advance(i, c);
                        }}
                      />
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
        {problem.cipher === 'aristocrat' && <p className="small muted">Tip: a letter turns orange if you used it twice. In an Aristocrat each letter is used only once.</p>}
      </details>

      {tools && problem.cipher === 'atbash' && problem.level !== 'hard' && (
        <details className="tool" open>
          <summary>🪞 Atbash flip table</summary>
          <AtbashTable />
        </details>
      )}
      {tools && problem.cipher === 'caesar' && (
        <details className="tool" open={problem.level !== 'hard'}>
          <summary>🎡 Shift wheel</summary>
          <CaesarWheel initial={problem.level === 'hard' ? 1 : 3} />
        </details>
      )}
    </div>
  );
}

/* ───────────────────────── Per-letter (Porta) ───────────────────────── */

function PerLetterSolver({ problem, answer, onChange, wrong, readOnly, tools = true }: SolverProps) {
  const [activeKey, setActiveKey] = useState<string>();
  const [activePos, setActivePos] = useState<number>();
  const chain = useFocusChain();
  const key = lettersOnly(problem.keyword ?? '');
  const set = (k: string, v: string) => onChange({ ...answer, cells: { ...answer.cells, [k]: v } });

  let n = 0;
  return (
    <div className="solver">
      <div className="cipher-text">
        {problem.cipherText.split(' ').map((w, wi) => (
          <div className="word" key={wi}>
            {w.split('').map((c, ci) => {
              if (!isLetter(c)) return <div className="cell punct" key={ci}><span className="kt">&nbsp;</span><span className="ct">{c}</span><span className="pt">{c}</span></div>;
              const i = n++;
              const k = String(i);
              const kl = key ? key[i % key.length] : '';
              const v = answer.cells[k] ?? '';
              return (
                <div className={['cell', activePos === i && 'same', wrong?.has(k) && 'wrong'].filter(Boolean).join(' ')} key={ci}>
                  <span className="kt">{kl}</span>
                  <span className="ct">{c}</span>
                  <input
                    ref={chain.reg(i)}
                    className="pt"
                    value={v}
                    disabled={readOnly}
                    autoCapitalize="characters"
                    autoComplete="off"
                    aria-label={`Letter ${i + 1}, cipher ${c}, key ${kl}`}
                    onFocus={(e) => { setActiveKey(kl); setActivePos(i); e.target.select(); }}
                    onKeyDown={chain.onKey(i, !v)}
                    onChange={(e) => {
                      const L = lastLetter(e.target.value);
                      set(k, L);
                      if (L) chain.advance(i);
                    }}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p className="small muted">The small colored letters on top are the keyword <b>{key}</b> repeated.</p>
      {tools && (
        <details className="tool" open={problem.level !== 'hard'}>
          <summary>🚪 Porta table {activeKey && <>— row for key <b>{activeKey}</b> is highlighted</>}</summary>
          <PortaTable highlightKey={activeKey} />
        </details>
      )}
    </div>
  );
}

/* ───────────────────────── Baconian ───────────────────────── */

function BaconianSolver({ problem, answer, onChange, wrong, readOnly, tools = true }: SolverProps) {
  const chain = useFocusChain();
  const groups = problem.cipherText.split(' ');
  const mode = problem.baconSymbols;
  const plainAB = Array.isArray(mode) && mode[0] === 'A' && mode[1] === 'B';
  const firstSym = Array.from(groups.join(''))[0];
  const other = (x: 'A' | 'B') => (x === 'A' ? 'B' : 'A');
  const translate = (sym: string): string => {
    if (plainAB) return sym;
    if (!answer.helper) return '';
    if (mode === 'letters') return HALF_A.includes(sym) ? answer.helper : other(answer.helper);
    return sym === firstSym ? answer.helper : other(answer.helper);
  };
  const set = (k: string, v: string) => onChange({ ...answer, cells: { ...answer.cells, [k]: v } });

  return (
    <div className="solver">
      {!plainAB && (
        <div className="helper-row">
          <span>{mode === 'letters' ? <>Letters <b>A–M</b> mean:</> : <>The symbol <b className="mono big">{firstSym}</b> means:</>}</span>
          {(['A', 'B'] as const).map((x) => (
            <button key={x} className={`chip ${answer.helper === x ? 'on' : ''}`} disabled={readOnly} onClick={() => onChange({ ...answer, helper: x })}>
              {x}
            </button>
          ))}
          <span className="small muted">{answer.helper ? 'Not sure? Switch it and see which one makes real words!' : 'Pick one to translate the symbols into A’s and B’s.'}</span>
        </div>
      )}
      <div className="bacon-groups">
        {groups.map((g, gi) => {
          const k = String(gi);
          const v = answer.cells[k] ?? '';
          const syms = Array.from(g);
          return (
            <div className={['bgroup', wrong?.has(k) && 'wrong'].filter(Boolean).join(' ')} key={gi}>
              <div className="bsyms mono">{syms.map((s, i) => <span key={i}>{s}</span>)}</div>
              {!plainAB && <div className="bab mono">{syms.map((s, i) => <span key={i}>{translate(s) || '·'}</span>)}</div>}
              <input
                ref={chain.reg(gi)}
                value={v}
                disabled={readOnly}
                autoCapitalize="characters"
                autoComplete="off"
                aria-label={`Letter for group ${gi + 1}`}
                onFocus={(e) => e.target.select()}
                onKeyDown={chain.onKey(gi, !v)}
                onChange={(e) => {
                  const L = lastLetter(e.target.value);
                  set(k, L);
                  if (L) chain.advance(gi);
                }}
              />
            </div>
          );
        })}
      </div>
      {tools && (
        <details className="tool" open={problem.level === 'easy'}>
          <summary>🥓 Bacon table (24 letters)</summary>
          <BaconTable />
        </details>
      )}
    </div>
  );
}

/* ───────────────────────── Cryptarithm ───────────────────────── */

function CryptarithmSolver({ problem, answer, onChange, wrong, readOnly }: SolverProps) {
  const eq = problem.equation!;
  const given = useMemo(() => givenCells(problem), [problem]);
  const letters = lettersIn(eq);
  const chain = useFocusChain();
  const val = (l: string) => given[l] ?? answer.cells[l] ?? '';
  const width = Math.max(...eq.operands.map((o) => o.length), eq.result.length);
  const set = (l: string, v: string) => onChange({ ...answer, cells: { ...answer.cells, [l]: v } });

  const usedBy: Record<string, string[]> = {};
  for (const l of letters) {
    const v = val(l);
    if (v !== '') (usedBy[v] ??= []).push(l);
  }

  const row = (word: string, op?: string) => (
    <div className="crow">
      <span className="cop">{op ?? ''}</span>
      {Array.from({ length: width - word.length }).map((_, i) => <span key={`p${i}`} className="ccell empty" />)}
      {word.split('').map((l, i) => (
        <span key={i} className={['ccell', wrong?.has(l) && 'wrong', l in given && 'given', !(l in given) && val(l) && 'typed'].filter(Boolean).join(' ')}
          title={l in given ? `Clue: ${l} = ${given[l]}` : val(l) ? `You said ${l} = ${val(l)}` : `${l} = ?`}>
          <b>{l}</b>
          <small>{val(l) || '?'}</small>
        </span>
      ))}
    </div>
  );

  return (
    <div className="solver crypt">
      <div className="cstack mono">
        {row(eq.operands[0])}
        {eq.operands.slice(1).map((o, i) => <div key={i}>{row(o, eq.op)}</div>)}
        <div className="cline" style={{ width: `${(width + 1) * 3}rem` }} />
        {row(eq.result)}
      </div>

      <div className="cletters">
        {letters.map((l, i) => {
          const v = val(l);
          const clash = v !== '' && (usedBy[v]?.length ?? 0) > 1;
          return (
            <label key={l} className={['cletter', l in given && 'given', wrong?.has(l) && 'wrong', clash && 'dup'].filter(Boolean).join(' ')}>
              <b className="mono">{l}</b>
              <input
                ref={chain.reg(i)}
                value={v}
                inputMode="numeric"
                disabled={readOnly || l in given}
                aria-label={`Digit for ${l}`}
                onFocus={(e) => e.target.select()}
                onKeyDown={chain.onKey(i, !v)}
                onChange={(e) => {
                  const d = lastDigit(e.target.value);
                  set(l, d);
                  if (d) chain.advance(i);
                }}
              />
            </label>
          );
        })}
      </div>

      <div className="digits" aria-label="Digit tracker">
        {Array.from({ length: 10 }, (_, d) => (
          <div key={d} className={`digit ${usedBy[d]?.length ? 'used' : ''} ${(usedBy[d]?.length ?? 0) > 1 ? 'dup' : ''}`}>
            <b>{d}</b>
            <small>{usedBy[d]?.join(',') ?? '–'}</small>
          </div>
        ))}
      </div>
      <p className="small muted">
        {Object.keys(given).length > 0 && <><span className="legend-given">🔑 shaded</span> = given by your coach. </>}
        Every letter is a different digit, and numbers never start with 0. Type your digits in the boxes above the tracker.
      </p>
    </div>
  );
}
