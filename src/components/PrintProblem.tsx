import { lettersIn } from '../ciphers/cryptarithm';
import type { Problem } from '../ciphers/types';
import { cipherInfo } from '../data/catalog';
import { givenCells } from '../lib/answers';
import { isLetter, lettersOnly } from '../lib/text';

/** Static, paper-friendly version of a problem with blanks to write in. */
export function PrintProblem({ problem: p, n }: { problem: Problem; n: number }) {
  const info = cipherInfo(p.cipher);
  const given = givenCells(p);
  const key = lettersOnly(p.keyword ?? '');
  let li = 0;
  return (
    <div className="pp">
      <div className="pp-head">
        <b>{n}. {info.emoji} {p.title}</b>
        <span className="pp-meta">{p.level} · {p.points} pts</span>
      </div>
      <p className="pp-prompt">{p.prompt}</p>
      {p.hintAlwaysShown && p.hint && <p className="pp-prompt">Hint: {p.hint}</p>}
      {p.kind === 'substitution' && p.given && (
        <p className="pp-prompt">Given: {Object.entries(p.given).map(([c, pl]) => `${c}→${pl}`).join(', ')}</p>
      )}
      {(p.kind === 'substitution' || p.kind === 'perLetter') && (
        <div className="pp-text mono">
          {p.cipherText.split(' ').map((w, wi) => (
            <span className="pp-word" key={wi}>
              {w.split('').map((c, ci) => {
                if (!isLetter(c)) return <span className="pp-cell punct" key={ci}>{p.kind === 'perLetter' && <i />}<b>{c}</b><u>{c}</u></span>;
                const kl = key ? key[li % key.length] : '';
                li++;
                return (
                  <span className="pp-cell" key={ci}>
                    {p.kind === 'perLetter' && <i>{kl}</i>}
                    <b>{c}</b>
                    <u>{given[c] ?? ' '}</u>
                  </span>
                );
              })}
            </span>
          ))}
        </div>
      )}
      {p.kind === 'choice' && (
        <ol className="pp-choices">{p.options!.map((o) => <li key={o}>{o}</li>)}</ol>
      )}
      {p.kind === 'blank' && <p className="pp-blank">Answer: ______________________</p>}
      {p.kind === 'baconian' && (
        <div className="pp-text mono">
          {p.cipherText.split(' ').map((g, gi) => (
            <span className="pp-cell bacon" key={gi}><b>{g}</b><u>&nbsp;</u></span>
          ))}
        </div>
      )}
      {p.kind === 'cryptarithm' && p.equation && (
        <div className="pp-crypt">
          <pre className="mono">{cryptLines(p)}</pre>
          <div className="pp-letters mono">
            {lettersIn(p.equation).map((l) => (
              <span key={l}>{l} = <u>{given[l] ?? '  '}</u></span>
            ))}
          </div>
        </div>
      )}
      {p.kind === 'substitution' && p.cipher === 'aristocrat' && (
        <table className="pp-rep mono">
          <tbody>
            <tr><th>Cipher</th>{'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => <td key={c}>{c}</td>)}</tr>
            <tr><th>Plain</th>{'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => <td key={c}>{given[c] ?? ''}</td>)}</tr>
          </tbody>
        </table>
      )}
    </div>
  );
}

function cryptLines(p: Problem) {
  const eq = p.equation!;
  const w = Math.max(...eq.operands.map((o) => o.length), eq.result.length);
  const sp = (s: string) => s.split('').join(' ');
  const pad = (s: string) => sp(s).padStart(w * 2 - 1, ' ');
  return [
    '  ' + pad(eq.operands[0]),
    ...eq.operands.slice(1).map((o) => `${eq.op} ` + pad(o)),
    '  ' + '-'.repeat(w * 2 - 1),
    '  ' + pad(eq.result),
  ].join('\n');
}
