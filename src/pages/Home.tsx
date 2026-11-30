import { Link } from 'react-router-dom';
import { LEVELS } from '../ciphers/types';
import { Video } from '../components/Video';
import { CIPHERS, GENERAL_VIDEOS } from '../data/catalog';
import { levelKey } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';

export function Home() {
  const { progress } = useProgress();
  const solvedIn = (id: string) => LEVELS.reduce((s, l) => s + (progress.solved[`${id}:${l}`] ?? 0), 0);
  const next = CIPHERS.find((c) => (progress.solved[levelKey(c.id, 'hard')] ?? 0) < 1) ?? CIPHERS[CIPHERS.length - 1];

  return (
    <div className="page">
      <div className="home-head">
        <div>
          <h1>🗺️ Your mission path</h1>
          <p className="lead">
            {progress.name ? <>Welcome back, Agent {progress.name}! </> : null}
            Go in order, from easiest to hardest. Each cipher has Easy, Medium and Hard levels.
          </p>
        </div>
        <Link className="btn primary big" to={`/learn/${next.id}`}>
          {solvedIn(CIPHERS[0].id) ? 'Keep going' : 'Start here'} → {next.emoji} {next.name}
        </Link>
      </div>

      <div className="path">
        {CIPHERS.map((c, i) => {
          const done = LEVELS.map((l) => progress.solved[levelKey(c.id, l)] ?? 0);
          const stars = LEVELS.reduce((s, l) => s + (progress.stars[levelKey(c.id, l)] ?? 0), 0);
          return (
            <Link key={c.id} to={`/learn/${c.id}`} className={`path-card ${c.id === next.id ? 'next' : ''}`} style={{ ['--accent' as string]: c.color }}>
              <span className="step">{i + 1}</span>
              <span className="path-emoji">{c.emoji}</span>
              <h3>{c.name}</h3>
              <p className="small">{c.tagline}</p>
              <div className="lvl-dots">
                {LEVELS.map((l, j) => (
                  <span key={l} className={`dot ${done[j] ? 'on' : ''}`} title={`${l}: ${done[j]} solved`}>{l[0].toUpperCase()}</span>
                ))}
              </div>
              <div className="path-meta small muted">
                <span title={`Difficulty ${c.difficulty} of 5`}>{'●'.repeat(c.difficulty)}{'○'.repeat(5 - c.difficulty)}</span>
                <span>{c.points}</span>
                {stars > 0 && <span className="path-stars">⭐ {stars}</span>}
              </div>
              {c.id === next.id && <span className="you-are-here">You are here!</span>}
            </Link>
          );
        })}
      </div>

      <h2>🎯 More ways to train</h2>
      <div className="grid4">
        <Link to="/quiz" className="card feature"><span>⚡</span><h3>Quick Quiz</h3><p>Multiple choice and fill-in-the-blank questions about every cipher.</p></Link>
        <Link to="/drill" className="card feature"><span>⏱️</span><h3>Timed Aristocrat</h3><p>Race the clock for bonus points, just like the real test.</p></Link>
        <Link to="/mock" className="card feature"><span>📝</span><h3>Mock Test</h3><p>A full practice test with every cipher type.</p></Link>
        <Link to="/print" className="card feature"><span>🖨️</span><h3>Printable Worksheets</h3><p>Make a worksheet and save it as a PDF or print it.</p></Link>
        <Link to="/reference" className="card feature"><span>📋</span><h3>Reference Sheet</h3><p>The tables you get on test day.</p></Link>
      </div>

      <h2>🎬 Tips from the pros</h2>
      <div className="videos">{GENERAL_VIDEOS.map((v) => <Video key={v.id} video={v} />)}</div>
    </div>
  );
}
