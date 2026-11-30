import { OFFICIAL_SAMPLE_URL } from '../config';
import { AtbashTable, BaconTable, FreqTable, PortaTable } from '../components/Tables';

export function ReferencePage() {
  return (
    <div className="page reference">
      <div className="ref-top no-print">
        <h1>📋 Reference sheet</h1>
        <button className="btn primary" onClick={() => window.print()}>🖨️ Print or Save as PDF</button>
      </div>
      <p className="muted no-print">On test day you get a sheet like this (you can’t bring your own). Get to know it so you can find things fast!{' '}
        <a href={OFFICIAL_SAMPLE_URL} target="_blank" rel="noreferrer">📄 See the official 2027 sample questions</a></p>
      <div className="sheet">
        <h2 className="print-only">Codebusters Reference Sheet</h2>
        <section className="card ref"><h2>🥓 Baconian (24 letters)</h2><BaconTable /><p className="small muted">I and J share a code. U and V share a code.</p></section>
        <section className="card ref"><h2>🚪 Porta</h2><PortaTable /></section>
        <section className="card ref"><h2>🪞 Atbash</h2><AtbashTable /></section>
        <section className="card ref"><h2>📊 English letter frequency (%)</h2><FreqTable /><p className="small muted">Most common: E T A O I N S H R. Most common short words: A, I, THE, AND, OF, TO, IS, IN.</p></section>
      </div>
    </div>
  );
}
