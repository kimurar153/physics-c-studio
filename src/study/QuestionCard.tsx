import { useId, useState } from 'react';
import type { Question } from '../content/parse';
import { useProgressStore } from '../store/progressStore';
import { gradeAnswer, type Result } from './grade';
import { InlineMarkdown, Markdown } from './Equation';

interface Props {
  question: Question;
  /** Progress id, such as "11:q1". */
  pid: string;
  number: number;
  /** Called with each checked answer that is not blank or unreadable (a quiz keeps the first). */
  onResult?: (correct: boolean) => void;
  /** Hide the "Solved · 3 tries" badge, which would give away a quiz answer. */
  hideProgress?: boolean;
  /** Accessible name for the Check button, when "Check question N" is not unique on the page. */
  checkLabel?: string;
}

/** One practice question with instant feedback and a full explanation. */
export function QuestionCard({ question: q, pid, number, onResult, hideProgress, checkLabel }: Props) {
  const progress = useProgressStore((s) => s.questions[pid]);
  const record = useProgressStore((s) => s.record);
  const [choice, setChoice] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [lastCounted, setLastCounted] = useState<string | null>(null);
  const promptId = useId();

  const check = () => {
    const r = gradeAnswer(q, q.type === 'mc' ? { kind: 'choice', index: choice } : { kind: 'number', text });
    setResult(r);
    if (r.status !== 'invalid') onResult?.(r.status === 'correct');
    // Not an attempt: nothing answered, the same answer again, or a question already solved.
    const answer = q.type === 'mc' ? String(choice) : text.trim();
    if (r.status === 'invalid' || answer === lastCounted || progress?.solved) return;
    setLastCounted(answer);
    record(pid, r.status === 'correct');
  };

  const tone =
    result?.status === 'correct'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
      : 'border-amber-200 bg-amber-50 text-amber-900';

  return (
    <article className="space-y-3 rounded-lg border border-slate-200 bg-white p-4" data-testid={`question-${q.id}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-semibold">Question {number}</h3>
        {progress && !hideProgress && (
          <span className={`text-xs ${progress.solved ? 'text-emerald-700' : 'text-slate-500'}`}>
            {progress.solved ? 'Solved' : 'Not solved yet'} · {progress.attempts} {progress.attempts === 1 ? 'try' : 'tries'}
          </span>
        )}
      </div>
      <div id={promptId} className="text-slate-800">
        <InlineMarkdown text={q.prompt} />
      </div>

      {q.type === 'mc' ? (
        <div role="radiogroup" aria-labelledby={promptId} className="space-y-1.5">
          {q.choices.map((c, k) => (
            <label
              key={k}
              className={`flex cursor-pointer items-start gap-2 rounded border px-3 py-2 ${
                choice === k ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <input
                type="radio"
                name={pid}
                checked={choice === k}
                onChange={() => {
                  setChoice(k);
                  setResult(null);
                }}
                className="mt-1"
              />
              <span className="font-mono text-xs text-slate-500">{String.fromCharCode(65 + k)}</span>
              <InlineMarkdown text={c} />
            </label>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setResult(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && check()}
            aria-label={`Your answer${q.unit ? ` in ${q.unit}` : ''}`}
            aria-describedby={promptId}
            placeholder="Your answer"
            className="w-48 rounded border border-slate-300 px-2 py-1 font-mono"
          />
          {q.unit && <span className="font-mono text-slate-500">{q.unit}</span>}
        </div>
      )}

      <button
        type="button"
        onClick={check}
        aria-label={checkLabel ?? `Check question ${number}`}
        className="rounded bg-slate-900 px-4 py-1.5 text-sm text-white hover:bg-slate-700"
      >
        Check
      </button>

      {/* Always mounted, so screen readers announce feedback when it appears. */}
      <div role="status" data-testid="feedback">
        {result && (
          <div className={`space-y-2 rounded border px-3 py-2 text-sm ${tone}`}>
            <p className="font-semibold">{result.feedback}</p>
            {result.whyWrong && <Markdown text={result.whyWrong} />}
            {result.status !== 'invalid' && (
              <div className="border-t border-current/20 pt-2">
                <p className="mb-1 font-semibold">Explanation</p>
                <Markdown text={q.explanation} />
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
