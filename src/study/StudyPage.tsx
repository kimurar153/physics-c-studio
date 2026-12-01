import { useMemo } from 'react';
import { Link } from 'react-router';
import { progressId } from '../content/load-ids';
import { COURSE_NAME, UNITS, type Course } from '../content/units';
import { unitScore, useProgressStore } from '../store/progressStore';
import { accuracyByUnit, fmtRate, missedQuestions, questionPool } from './practice';
import { useAllQuestions } from './useContent';

/** Unit list for all 13 units, in College Board order, with progress. */
export default function StudyPage() {
  const questions = useProgressStore((s) => s.questions);
  const visited = useProgressStore((s) => s.visited);
  const saveOk = useProgressStore((s) => s.saveOk);
  // Every unit is written; the questions load in the background for the scores.
  const all = useAllQuestions();
  const pool = useMemo(() => questionPool(all ?? new Map()), [all]);
  const acc = accuracyByUnit(pool, questions);
  const unsolvedMisses = missedQuestions(pool, questions).filter((m) => !m.solved).length;

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Study Hub</h1>
        <p className="text-slate-600">
          All 13 units of AP Physics C. Each unit has notes, key equations, a worked example, an interactive model, and
          original practice questions.
        </p>
        <Link to="/study/sims" className="text-sm text-blue-700 underline">
          Browse every interactive
        </Link>
        <div className="grid gap-2 rounded-lg border border-slate-200 bg-white p-3 text-sm sm:grid-cols-4" data-testid="dashboard">
          <div>
            <p className="text-slate-500">Right on the first try, of questions tried</p>
            <p className="text-lg font-semibold" data-testid="overall-accuracy">
              {fmtRate(acc.overall.rate)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Questions tried</p>
            <p className="text-lg font-semibold" data-testid="overall-tried">
              {acc.overall.attempted} of {acc.overall.total}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Solved</p>
            <p className="text-lg font-semibold">
              {acc.overall.solved} of {acc.overall.total}
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <Link to="/practice" className="text-blue-700 underline">
              Start a mixed quiz
            </Link>
            <Link to="/practice/review" className="text-blue-700 underline">
              Review missed ({unsolvedMisses})
            </Link>
          </div>
        </div>
        {!saveOk && (
          <p role="status" className="text-sm text-amber-700">
            This browser is not letting the app save your progress (private window or storage full).
          </p>
        )}
      </div>

      {(['mechanics', 'em'] as Course[]).map((course) => (
        <div key={course} className="space-y-2">
          <h2 className="text-lg font-semibold">{COURSE_NAME[course]}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {UNITS.filter((u) => u.course === course).map((u) => {
              const ready = all ? all.has(u.unit) : true;
              const qs = all?.get(u.unit) ?? [];
              const score = unitScore(
                questions,
                qs.map((q) => progressId(u.unit, q.id)),
              );
              return (
                <li key={u.unit}>
                  <Link
                    to={`/study/${u.unit}`}
                    className="block h-full space-y-1 rounded-lg border border-slate-200 bg-white p-3 hover:border-slate-400"
                    data-testid={`unit-${u.unit}`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold">
                        {u.unit}. {u.title}
                      </span>
                      {ready ? (
                        qs.length > 0 && (
                          <span className="shrink-0 text-xs text-slate-500">
                            {score.solved}/{score.total} solved
                          </span>
                        )
                      ) : (
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 text-xs text-slate-500">coming soon</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">{u.topics}</p>
                    {ready && (acc.units.get(u.unit)?.attempted ?? 0) > 0 ? (
                      <p className="text-xs text-slate-600" data-testid={`accuracy-${u.unit}`}>
                        {fmtRate(acc.units.get(u.unit)!.rate)} right on the first try ({acc.units.get(u.unit)!.firstTry} of{' '}
                        {acc.units.get(u.unit)!.attempted} tried)
                      </p>
                    ) : (
                      ready && visited.includes(u.unit) && <p className="text-xs text-emerald-700">Visited</p>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
