import { useCircuitStore } from '../store/circuitStore';
import { countsAsCorrect, gradePrediction } from './predict';

/** Turn predict mode on and off, reveal everything, and show a running score. */
export function PredictBar() {
  const predictMode = useCircuitStore((s) => s.predictMode);
  const revealAll = useCircuitStore((s) => s.revealAll);
  const predictions = useCircuitStore((s) => s.predictions);
  const setPredictMode = useCircuitStore((s) => s.setPredictMode);
  const setRevealAll = useCircuitStore((s) => s.setRevealAll);

  const grades = Object.values(predictions).map((p) => gradePrediction(p.predicted, p.actual));
  const correct = grades.filter(countsAsCorrect).length;

  return (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-lg border px-3 py-2 text-sm ${
        predictMode ? 'border-violet-300 bg-violet-50' : 'border-slate-200 bg-white'
      }`}
    >
      <label className="flex items-center gap-2 font-medium">
        <input
          type="checkbox"
          checked={predictMode}
          onChange={(e) => setPredictMode(e.target.checked)}
          className="h-4 w-4 accent-violet-700"
        />
        Predict mode
      </label>
      {predictMode ? (
        <>
          <span className="text-slate-600">
            Readings are hidden. Click a part, predict its voltage or current, then check.
          </span>
          {grades.length > 0 && (
            <span className="font-mono text-violet-900" data-testid="predict-score">
              {correct} of {grades.length} correct
            </span>
          )}
          <button
            type="button"
            onClick={() => setRevealAll(!revealAll)}
            className="ml-auto rounded border border-violet-300 bg-white px-3 py-1 text-violet-800 hover:bg-violet-100"
          >
            {revealAll ? 'Hide readings' : 'Reveal all'}
          </button>
        </>
      ) : (
        <span className="text-slate-500">Hide the readings and test yourself before you look.</span>
      )}
    </div>
  );
}
