import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Question } from '../content/parse';
import { COURSE_NAME, UNITS, type Course } from '../content/units';
import { useProgressStore } from '../store/progressStore';
import { buildQuiz, missedQuestions, questionPool, quizScore, recordFirst, type PoolItem } from './practice';
import { QuestionCard } from './QuestionCard';
import { useAllQuestions } from './useContent';

const SIZES = [5, 10, 25] as const;
const unitTitle = (n: number) => UNITS.find((u) => u.unit === n)?.title ?? '';

interface Run {
  items: PoolItem[];
  /** Index of the question on screen. */
  at: number;
  /** Result of the first checked answer to each question in this quiz, by progress id. */
  first: Record<string, boolean>;
}

function QuizSetup({ byUnit, onStart }: { byUnit: Map<number, Question[]>; onStart: (units: number[], count: number) => void }) {
  const ready = [...byUnit.keys()];
  const [units, setUnits] = useState<number[]>([]);
  const [count, setCount] = useState<number>(10);
  const toggle = (n: number) => setUnits(units.includes(n) ? units.filter((u) => u !== n) : [...units, n]);
  const available = units.reduce((s, u) => s + (byUnit.get(u)?.length ?? 0), 0);
  return (
    <div className="space-y-4">
      {(['mechanics', 'em'] as Course[]).map((course) => {
        const own = UNITS.filter((u) => u.course === course && ready.includes(u.unit)).map((u) => u.unit);
        const all = own.every((n) => units.includes(n));
        return (
          <fieldset key={course} className="space-y-2">
            <legend className="flex items-center gap-3 font-semibold">
              {COURSE_NAME[course]}
              <button
                type="button"
                className="text-sm font-normal text-blue-700 underline"
                onClick={() => setUnits(all ? units.filter((u) => !own.includes(u)) : [...new Set([...units, ...own])])}
              >
                {all ? 'Clear' : 'Select all'}
              </button>
            </legend>
            <div className="grid gap-1 sm:grid-cols-2">
              {own.map((n) => (
                <label key={n} className="flex items-center gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-sm">
                  <input type="checkbox" checked={units.includes(n)} onChange={() => toggle(n)} />
                  {n}. {unitTitle(n)}
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      <div role="group" aria-label="Number of questions" className="flex flex-wrap items-center gap-2 text-sm">
        <span aria-hidden="true">Questions:</span>
        {SIZES.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={count === n}
            onClick={() => setCount(n)}
            className={`rounded border px-4 py-2 ${count === n ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white'}`}
          >
            {n}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={units.length === 0}
        onClick={() => onStart(units, count)}
        className="rounded bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-40"
      >
        Start quiz
      </button>
      {units.length > 0 && available < count && (
        <p className="text-sm text-slate-500">
          The units you picked have {available} questions, so the quiz will have {available}.
        </p>
      )}
    </div>
  );
}

function QuizSummary({ run, onAgain }: { run: Run; onAgain: () => void }) {
  const { right, answered, missed } = quizScore(run.items, run.first);
  return (
    <div className="space-y-3" data-testid="quiz-summary">
      <h2 className="text-lg font-semibold">Quiz finished</h2>
      <p>
        <span data-testid="quiz-score">
          {right} of {run.items.length}
        </span>{' '}
        right on your first answer in this quiz{answered < run.items.length && ` (${run.items.length - answered} skipped)`}.
        Trying again after a wrong answer does not change this score.
      </p>
      {missed.length > 0 && (
        <div className="space-y-1">
          <p className="text-sm font-semibold">Missed this time</p>
          <ul className="list-inside list-disc text-sm">
            {missed.map((p) => (
              <li key={p.pid}>
                <Link to={`/study/${p.unit}`} className="text-blue-700 underline">
                  Unit {p.unit}, question {p.number}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={onAgain} className="rounded bg-slate-900 px-4 py-2 text-sm text-white">
          New quiz
        </button>
        <Link to="/practice/review" className="rounded border border-slate-300 px-4 py-2 text-sm">
          Review missed questions
        </Link>
      </div>
    </div>
  );
}

/** Mixed quizzes from any units, one question at a time. */
export default function PracticePage() {
  const all = useAllQuestions();
  return all ? <Practice byUnit={all} /> : <p className="text-sm text-slate-500">Loading questions…</p>;
}

function Practice({ byUnit }: { byUnit: Map<number, Question[]> }) {
  const pool = useMemo(() => questionPool(byUnit), [byUnit]);
  const progress = useProgressStore((s) => s.questions);
  const missedCount = missedQuestions(pool, progress).filter((m) => !m.solved).length;
  const [run, setRun] = useState<Run | null>(null);
  const position = useRef<HTMLParagraphElement>(null);
  // Each new question takes the focus, so Enter on "Next" cannot skip the following one unseen.
  useEffect(() => position.current?.focus(), [run?.at, run?.items]);

  const start = (units: number[], count: number) => {
    const solved = new Set(Object.keys(progress).filter((id) => progress[id].solved));
    setRun({ items: buildQuiz(pool, units, count, Date.now(), solved), at: 0, first: {} });
  };

  const current = run && run.at < run.items.length ? run.items[run.at] : null;
  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Practice</h1>
        <p className="text-slate-600">
          Mixed quizzes from any units. Your answers count toward the same progress as the unit pages.{' '}
          <Link to="/practice/review" className="text-blue-700 underline">
            Review missed questions
          </Link>{' '}
          ({missedCount} still unsolved).
        </p>
      </div>
      {!run && <QuizSetup byUnit={byUnit} onStart={start} />}
      {run && current && (
        <div className="space-y-3">
          <p ref={position} tabIndex={-1} className="text-sm text-slate-500 outline-none" data-testid="quiz-position">
            Question {run.at + 1} of {run.items.length} · Unit {current.unit}: {unitTitle(current.unit)}
          </p>
          <QuestionCard
            key={`${run.at}:${current.pid}`}
            question={current.question}
            pid={current.pid}
            number={run.at + 1}
            hideProgress
            onResult={(correct) => setRun((r) => r && { ...r, first: recordFirst(r.first, current.pid, correct) })}
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => setRun({ ...run, at: run.at + 1 })} className="rounded bg-slate-900 px-4 py-2 text-sm text-white">
              {current.pid in run.first ? (run.at + 1 < run.items.length ? 'Next question' : 'Finish') : 'Skip'}
            </button>
            <button type="button" onClick={() => setRun(null)} className="rounded border border-slate-300 px-4 py-2 text-sm">
              Quit
            </button>
          </div>
        </div>
      )}
      {run && !current && <QuizSummary run={run} onAgain={() => setRun(null)} />}
    </section>
  );
}
