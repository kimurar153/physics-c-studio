import { useState } from 'react';
import { frqPoints, type Frq } from '../content/frq';
import { useProgressStore } from '../store/progressStore';
import { Markdown } from './Equation';

interface Props {
  frq: Frq;
  /** Progress id, such as "frq:8:charged-shell". */
  pid: string;
  number: number;
}

/**
 * One free response question. The student works each part on paper (or in the box), then opens
 * the model solution and ticks the scoring guide lines they earned. Saving keeps their best score.
 */
export function FrqCard({ frq, pid, number }: Props) {
  const best = useProgressStore((s) => s.frqs[pid]);
  const saveFrq = useProgressStore((s) => s.saveFrq);
  const total = frqPoints(frq);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [earned, setEarned] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<number | null>(null);
  const score = Object.values(earned).filter(Boolean).length;
  const allOpen = frq.parts.every((p) => open[p.label]);

  return (
    <article className="space-y-3 rounded-lg border border-slate-200 bg-white p-4" data-testid={`frq-${frq.id}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          FRQ {number}. {frq.title}
        </h3>
        <span className="text-xs text-slate-500">
          {total} points{best && ` · best ${best.best} of ${best.total}`}
        </span>
      </div>
      <Markdown text={frq.setup} />
      {frq.parts.map((p) => (
        <section key={p.label} className="space-y-2 border-t border-slate-200 pt-3" aria-label={`Part ${p.label}`}>
          <div className="flex gap-2">
            <span className="font-semibold">({p.label})</span>
            <div className="min-w-0 flex-1">
              <Markdown text={p.prompt} />
            </div>
          </div>
          <textarea
            aria-label={`Your answer to part (${p.label})`}
            placeholder="Work it out on paper, or type your answer here (not saved)."
            rows={3}
            className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-sm"
          />
          {open[p.label] ? (
            <div className="space-y-2 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
              <p className="font-semibold">Model solution</p>
              <Markdown text={p.solution} />
              <p className="font-semibold">Scoring guide: tick each point you earned</p>
              <ul className="space-y-1">
                {p.rubric.map((r, k) => {
                  const key = `${p.label}${k}`;
                  return (
                    <li key={key}>
                      <label className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          className="mt-1"
                          checked={!!earned[key]}
                          onChange={(e) => {
                            setEarned({ ...earned, [key]: e.target.checked });
                            setSaved(null);
                          }}
                        />
                        <span className="min-w-0 flex-1">
                          <Markdown text={r} />
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setOpen({ ...open, [p.label]: true })}
              className="rounded border border-slate-300 px-3 py-1 text-sm hover:bg-slate-100"
            >
              Show the solution for ({p.label})
            </button>
          )}
        </section>
      ))}
      <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-3 text-sm">
        <span data-testid="frq-score">
          Your score: {score} of {total}
        </span>
        <button
          type="button"
          disabled={!allOpen}
          onClick={() => {
            saveFrq(pid, score, total);
            setSaved(score);
          }}
          className="rounded bg-slate-900 px-3 py-1 text-white disabled:opacity-40"
        >
          Save score
        </button>
        {!allOpen && <span className="text-slate-500">Open every part's solution to score it.</span>}
        {saved !== null && (
          <span role="status" className="text-emerald-700">
            Saved {saved} of {total}.
          </span>
        )}
      </div>
    </article>
  );
}
