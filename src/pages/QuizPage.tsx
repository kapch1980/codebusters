import { QuizRound } from '../components/QuizRound';
import { CIPHERS } from '../data/catalog';

const ALL = CIPHERS.map((c) => c.id);

export function QuizPage() {
  return (
    <div className="page narrow">
      <h1>⚡ Quick Quiz</h1>
      <p className="lead">Five fast questions, multiple choice and fill in the blank, about all six ciphers. The real test has questions like these too!</p>
      <QuizRound ciphers={ALL} />
    </div>
  );
}
