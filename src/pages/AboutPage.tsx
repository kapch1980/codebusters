import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div className="page narrow">
      <h1>👪 For parents & coaches</h1>
      <div className="card">
        <h2>What is this?</h2>
        <p>
          A free, self-paced trainer for the Science Olympiad <b>Codebusters</b> event (2027 rules), made for kids around 10–12.
          It covers the six cipher types on the test, in order from easiest to hardest: Atbash, Caesar, Baconian, Porta, Cryptarithm and Aristocrat.
        </p>
        <h2>How kids should use it</h2>
        <ol className="steps">
          <li>Follow the mission path on the home page.</li>
          <li>For each cipher: read the lesson, watch a video, then practice Easy → Medium → Hard. The next level unlocks after 3 solves. The Quick Quiz tab has multiple-choice and fill-in-the-blank questions. Challenge Sets have 100 puzzles per cipher, opened 10 at a time per level: solve the open ones to unlock the next batch.</li>
          <li>Try the <Link to="/drill">Timed Aristocrat</Link> for speed, then a <Link to="/mock">Mock Test</Link>.</li>
          <li>Print <Link to="/print">worksheets</Link> for offline practice or partner work (Codebusters is a 2-person event!).</li>
        </ol>
        <h2>Unlock every level</h2>
        <p>
          Levels normally unlock as kids progress. Coaches, parents and experienced kids can skip ahead by adding{' '}
          <code>?unlock=all</code> to any link, for example <code>{window.location.origin + window.location.pathname}?unlock=all</code>.
          It’s remembered on that device. Use <code>?unlock=off</code> to lock the levels again. You can also toggle it on the <Link to="/progress">My progress</Link> page.
        </p>
        <h2>Privacy</h2>
        <p>
          No sign-up is needed. Progress is stored in this browser (localStorage).
          <b> Logging in is optional:</b> if a parent or coach logs in with Google to save progress across devices, we store
          the account’s name, email and the practice progress (stars, badges, scores) in Google Firebase, and nothing else.
          We recommend a parent logs in for kids under 13. To delete a saved account, contact the site owner.
          Anonymous totals (like “puzzles solved today”) are counted without any personal information.
          Videos use YouTube’s privacy-enhanced mode and only load when your child presses play. The visit counter in the footer is just a number. It uses no cookies and collects nothing about who visited.
        </p>
        <h2>Coaches: add your own puzzles</h2>
        <p>
          The “Challenge Sets” tab can read from a Google Sheet with one tab per cipher. You just type the plain message, and the site encrypts it.
          See <code>sheet-template/README.md</code> in the project for the column format.
        </p>
      </div>
    </div>
  );
}
