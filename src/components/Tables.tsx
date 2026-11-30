import { useState } from 'react';
import { baconTable } from '../ciphers/baconian';
import { portaTable } from '../ciphers/porta';
import { ENGLISH_FREQ } from '../data/catalog';
import { ALPHABET, chr } from '../lib/text';

export function AtbashTable() {
  return (
    <table className="ref-table mono">
      <tbody>
        <tr>{ALPHABET.slice(0, 13).split('').map((c) => <td key={c}>{c}</td>)}</tr>
        <tr className="ref-arrows">{ALPHABET.slice(0, 13).split('').map((c) => <td key={c}>↕</td>)}</tr>
        <tr>{ALPHABET.slice(0, 13).split('').map((c, i) => <td key={c}>{chr(25 - i)}</td>)}</tr>
      </tbody>
    </table>
  );
}

export function BaconTable({ highlight }: { highlight?: string }) {
  const rows = baconTable();
  return (
    <div className="bacon-grid mono">
      {rows.map((r) => (
        <div key={r.letter} className={`bacon-cell ${highlight && r.letter.includes(highlight) ? 'hl' : ''}`}>
          <b>{r.letter}</b>
          <span>{r.code}</span>
        </div>
      ))}
    </div>
  );
}

export function PortaTable({ highlightKey }: { highlightKey?: string }) {
  const rows = portaTable();
  const hk = highlightKey ? Math.floor((highlightKey.charCodeAt(0) - 65) / 2) : -1;
  return (
    <div className="scroll-x">
      <table className="ref-table porta mono">
        <thead>
          <tr>
            <th>Keys</th>
            {ALPHABET.slice(0, 13).split('').map((c) => <th key={c}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.keys} className={i === hk ? 'hl' : ''}>
              <th>{r.keys[0]},{r.keys[1]}</th>
              {r.row.split('').map((c, j) => <td key={j}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small muted">Find the key letter’s row. Letters in the header row (A–M) swap with the letter below them in that row, and the swap works both ways.</p>
    </div>
  );
}

export function FreqTable() {
  const max = ENGLISH_FREQ[0][1];
  return (
    <div className="freq">
      {ENGLISH_FREQ.map(([c, f]) => (
        <div key={c} className="freq-col" title={`${c}: ${f}%`}>
          <div className="freq-bar" style={{ height: `${(f / max) * 100}%` }} />
          <b className="mono">{c}</b>
          <span>{f >= 1 ? f.toFixed(0) : f.toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
}

/** Interactive shift wheel: slide to see the two alphabets line up. */
export function CaesarWheel({ initial = 3 }: { initial?: number }) {
  const [shift, setShift] = useState(initial);
  return (
    <div className="wheel">
      <label className="wheel-label">
        Shift: <b>{shift}</b>
        <input type="range" min={0} max={25} value={shift} onChange={(e) => setShift(Number(e.target.value))} />
      </label>
      <div className="scroll-x">
        <table className="ref-table mono">
          <tbody>
            <tr><th>Plain</th>{ALPHABET.split('').map((c) => <td key={c}>{c}</td>)}</tr>
            <tr><th>Cipher</th>{ALPHABET.split('').map((c, i) => <td key={c} className="accent">{chr(i + shift)}</td>)}</tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
