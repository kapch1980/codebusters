import { useEffect, useRef, useState } from 'react';
import type { Problem } from '../ciphers/types';
import { cloud } from '../lib/cloud';
import { useProgress } from '../lib/ProgressContext';

const KINDS = [
  { id: 'wrong-answer', label: '🤔 The answer looks wrong' },
  { id: 'typo', label: '✏️ Typo or confusing words' },
  { id: 'bug', label: '🐞 Something is broken' },
  { id: 'idea', label: '💡 I have an idea' },
  { id: 'other', label: '💬 Something else' },
] as const;

/**
 * "Report a problem": logged-in users send a note that lands in the admin dashboard (Reports tab).
 * Logged-out users are asked to log in first, so every report has a real person to reply to.
 */
export function ReportButton({ problem, className = 'btn ghost small' }: { problem?: Problem; className?: string }) {
  const { cloudEnabled, user, signIn } = useProgress();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<string>(problem ? 'wrong-answer' : 'bug');
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    box.current?.focus();
    return () => window.removeEventListener('keydown', esc);
  }, [open, user]);

  if (!cloudEnabled) return null;

  const close = () => {
    setOpen(false);
    if (state === 'sent') { setMessage(''); setState('idle'); }
  };

  const send = async () => {
    if (!user || !message.trim()) return;
    setState('sending');
    try {
      const c = await cloud();
      await c!.submitReport(user, {
        kind,
        message,
        page: window.location.hash || '#/',
        problemId: problem?.id,
        cipher: problem?.cipher,
        level: problem?.level,
        puzzle: problem?.cipherText,
        answer: problem?.plainText,
      });
      setState('sent');
    } catch {
      setState('error');
    }
  };

  return (
    <>
      <button className={className} onClick={() => setOpen(true)} title="Tell us if something looks wrong">🚩 Report a problem</button>
      {open && (
        <div className="modal-back no-print" onClick={close}>
          <div className="modal card" role="dialog" aria-modal="true" aria-labelledby="report-title" onClick={(e) => e.stopPropagation()}>
            <h3 id="report-title">🚩 Report a problem</h3>
            {!user ? (
              <>
                <p>Please log in first, so we can write back to you when it’s fixed.</p>
                <div className="actions">
                  <button className="btn primary" onClick={signIn}>Log in with Google</button>
                  <button className="btn ghost" onClick={close}>Cancel</button>
                </div>
              </>
            ) : state === 'sent' ? (
              <>
                <p>Thank you, {user.name.split(' ')[0]}! 🙌 We got your report and will take a look.</p>
                <div className="actions"><button className="btn primary" onClick={close}>Close</button></div>
              </>
            ) : (
              <>
                {problem && (
                  <p className="small muted">
                    About this puzzle: <b>{problem.title}</b> ({problem.level}) <code className="report-puzzle">{problem.cipherText.slice(0, 80)}{problem.cipherText.length > 80 ? '…' : ''}</code>
                  </p>
                )}
                <label className="field">
                  <span>What kind of problem?</span>
                  <select value={kind} onChange={(e) => setKind(e.target.value)}>
                    {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>Tell us what happened</span>
                  <textarea
                    ref={box}
                    rows={4}
                    maxLength={1000}
                    value={message}
                    placeholder={problem ? 'For example: I think letter 3 should be E, not A.' : 'What were you doing, and what went wrong?'}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </label>
                <p className="small muted">We’ll see your name and email ({user.email}) so we can reply.</p>
                {state === 'error' && <p className="msg">Sorry, that didn’t send. Please try again.</p>}
                <div className="actions">
                  <button className="btn primary" disabled={!message.trim() || state === 'sending'} onClick={send}>
                    {state === 'sending' ? 'Sending…' : 'Send report'}
                  </button>
                  <button className="btn ghost" onClick={close}>Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
