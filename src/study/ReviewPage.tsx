import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import type { Question } from '../content/parse';
import { UNITS } from '../content/units';
import { useProgressStore } from '../store/progressStore';
import { missedQuestions, questionPool } from './practice';
import { QuestionCard } from './QuestionCard';
import { useAllQuestions } from './useContent';

/** Every question you have answered wrong, to try again. */
export default function ReviewPage() {
  const all = useAllQuestions();
  return all ? <Review byUnit={all} /> : <p className="text-sm text-slate-500">Loading questions…</p>;
}

function Review({ byUnit }: { byUnit: Map<number, Question[]> }) {
  const pool = useMemo(() => questionPool(byUnit), [byUnit]);
  const progress = useProgressStore((s) => s.questions);
  // The list is fixed when the page opens, so a question does not vanish the moment it is solved.
  const [list] = useState(() => missedQuestions(pool, progress));
  const [onlyUnsolved, setOnlyUnsolved] = useState(true);
  // Filter on the snapshot, so a question solved here stays on screen with its feedback.
  const shown = list.filter((m) => !onlyUnsolved || !m.solved);

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <Link to="/practice" className="text-sm text-blue-700 underline">
          ← Practice
        </Link>
        <h1 className="text-xl font-semibold">Missed questions</h1>
        <p className="text-slate-600">
          Every question you answered wrong at least once. Solving one now marks it solved, but your first-try accuracy
          does not change.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyUnsolved} onChange={(e) => setOnlyUnsolved(e.target.checked)} />
          Only questions not solved yet
        </label>
      </div>
      {list.length === 0 ? (
        <p className="text-slate-600" data-testid="review-empty">
          Nothing missed yet. Try a{' '}
          <Link to="/practice" className="text-blue-700 underline">
            mixed quiz
          </Link>
          .
        </p>
      ) : shown.length === 0 ? (
        <p className="text-slate-600" data-testid="review-empty">
          Every missed question is solved now. Untick the box to see them all.
        </p>
      ) : (
        <ol className="space-y-4" data-testid="review-list">
          {shown.map((m, k) => (
            <li key={m.pid} className="space-y-1">
              <p className="text-sm text-slate-500">
                <Link to={`/study/${m.unit}`} className="text-blue-700 underline">
                  Unit {m.unit}: {UNITS.find((u) => u.unit === m.unit)?.title}
                </Link>
                , question {m.number}
              </p>
              <QuestionCard
                question={m.question}
                pid={m.pid}
                number={k + 1}
                checkLabel={`Check unit ${m.unit} question ${m.number}`}
              />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
