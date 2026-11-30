import confetti from 'canvas-confetti';

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function celebrate(size: 'small' | 'big' = 'small') {
  if (reduced()) return;
  const colors = ['#22b07d', '#f2a516', '#e8606a', '#4f7cff', '#9b5de5', '#d6336c'];
  if (size === 'small') {
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.7 }, colors });
  } else {
    confetti({ particleCount: 120, spread: 100, origin: { x: 0.2, y: 0.7 }, colors });
    confetti({ particleCount: 120, spread: 100, origin: { x: 0.8, y: 0.7 }, colors });
  }
}
