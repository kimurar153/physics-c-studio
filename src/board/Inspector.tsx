import { useState } from 'react';
import type { CircuitElement, SolveResult } from '../sim/types';
import { fmtSI, parseSI, UNIT } from '../sim/units';
import { useCircuitStore } from '../store/circuitStore';
import { INSTANT_FACTOR, MAX_PROBES, sameProbe, type Quantity } from '../sim/simulation';
import {
  brightnessOf,
  flagsFor,
  fmtReading,
  hasValue,
  isRevealed,
  labelsFor,
  mustBePositive,
  partInfo,
  readingsFor,
  NOT_REAL,
} from './boardModel';
import type { Artifacts } from '../sim/artifacts';
import { wireCurrents } from '../sim/wires';
import { fmtPct, gradedReading, gradePrediction, isZeroEnough, predictionKey, zeroFloor } from './predict';
import { useSolution } from './useSolution';

export function Inspector() {
  const elements = useCircuitStore((s) => s.elements);
  const selectedId = useCircuitStore((s) => s.selectedId);
  const { update, remove, rotate, toggleSwitch } = useCircuitStore.getState();
  const predictMode = useCircuitStore((s) => s.predictMode);
  const revealAll = useCircuitStore((s) => s.revealAll);
  const predictions = useCircuitStore((s) => s.predictions);
  const { result, wireI, artifacts } = useSolution();
  const el = elements.find((e) => e.id === selectedId);

  if (!el) {
    return (
      <aside className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-500">
        Select a part to see its value, voltage, current, and power.
      </aside>
    );
  }

  const info = partInfo(el.type);
  const label = labelsFor(elements)[el.id];
  const art = flagsFor(artifacts, el.id);
  const r = readingsFor(el, result, wireI, art);
  const view = { predictMode, revealAll, predictions };
  // Each reading shows once that quantity is predicted. Power needs both, since P = V I.
  const showV = isRevealed(el.id, view, 'V');
  const showI = isRevealed(el.id, view, 'I');
  const revealed = showV || showI;

  return (
    <aside className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 text-sm" aria-label="Inspector">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-semibold">
          {info.name} {label && <span className="text-slate-500">{label}</span>}
        </h2>
        <span className="text-xs text-slate-400">
          ({el.a.join(', ')}){el.type !== 'GND' && <> → ({el.b.join(', ')})</>}
        </span>
      </div>

      {hasValue(el.type) && (
        <SIField
          key={`${el.id}:${el.value}`}
          label={el.type === 'B' ? 'Resistance' : 'Value'}
          unit={info.unit}
          value={el.value}
          positive={mustBePositive(el.type)}
          onCommit={(value) => update(el.id, { value })}
        />
      )}

      {el.type === 'B' && (
        <SIField
          key={`${el.id}:rated:${el.rated}`}
          label="Full brightness at"
          unit={UNIT.P}
          value={el.rated ?? 1}
          positive
          onCommit={(rated) => update(el.id, { rated })}
        />
      )}

      {el.type === 'SW' && (
        <button
          type="button"
          onClick={() => toggleSwitch(el.id)}
          className="w-full rounded border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
        >
          Switch is {el.closed ? 'closed' : 'open'}. Click to {el.closed ? 'open' : 'close'} it.
        </button>
      )}

      {predictMode && el.type !== 'GND' && (
        <PredictPanel key={el.id} el={el} result={result} wireI={wireI} art={art} artifacts={artifacts} />
      )}

      {revealed ? (
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-slate-500">Voltage</dt>
        <dd className="font-mono" data-testid="inspector-voltage">{showV ? r.voltage : '?'}</dd>
        <dt className="text-slate-500">Current</dt>
        <dd className="font-mono" data-testid="inspector-current">{showI ? r.current : '?'}</dd>
        <dt className="text-slate-500">Power</dt>
        <dd className="font-mono" data-testid="inspector-power">{showV && showI ? r.power : '?'}</dd>
        {el.type === 'B' && showV && showI && (
          <>
            <dt className="text-slate-500">Brightness</dt>
            <dd className="font-mono">{art.v || art.i ? NOT_REAL : `${Math.round(brightnessOf(el, result) * 100)}%`}</dd>
          </>
        )}
      </dl>
      ) : (
        <p className="rounded bg-slate-50 px-2 py-1.5 text-xs text-slate-500" data-testid="readings-hidden">
          Readings are hidden until you make a prediction.
        </p>
      )}
      <SignNote el={el} />
      {el.type !== 'GND' && <PlotButtons id={el.id} />}

      <div className="flex gap-2">
        {el.type !== 'GND' && (
          <button type="button" onClick={() => rotate(el.id)} className="rounded border border-slate-300 px-3 py-1.5 hover:bg-slate-100">
            Rotate (R)
          </button>
        )}
        <button
          type="button"
          onClick={() => remove(el.id)}
          className="rounded border border-red-300 px-3 py-1.5 text-red-700 hover:bg-red-50"
        >
          Delete
        </button>
      </div>
    </aside>
  );
}

function SignNote({ el }: { el: CircuitElement }) {
  if (el.type === 'GND') return <p className="text-xs text-slate-500">Ground defines 0 V.</p>;
  if (el.type === 'W') return <p className="text-xs text-slate-500">An ideal wire has no voltage across it.</p>;
  return (
    <p className="text-xs text-slate-500">
      Voltage is V at ({el.a.join(', ')}) minus V at ({el.b.join(', ')}). Positive current flows that same way
      through the part.
      {el.type === 'V' && ' The + terminal is the first end you placed.'}
    </p>
  );
}

interface SIFieldProps {
  label: string;
  unit: string;
  value: number;
  positive: boolean;
  onCommit: (v: number) => void;
}

/** Text field that accepts SI prefixes such as 4.7k, 100u, or 10m. */
function SIField({ label, unit, value, positive, onCommit }: SIFieldProps) {
  const [draft, setDraft] = useState(fmtSI(value, unit));
  const [error, setError] = useState<string | null>(null);

  const commit = () => {
    const v = parseSI(draft, unit);
    if (!Number.isFinite(v)) {
      setError('Could not read that. Try 4.7k, 100u, or 10m.');
      return;
    }
    if (positive && v <= 0) {
      setError('Must be greater than zero.');
      return;
    }
    setError(null);
    if (v !== value) onCommit(v);
    else setDraft(fmtSI(value, unit));
  };

  return (
    <label className="block space-y-1">
      <span className="text-slate-500">{label}</span>
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') {
            setDraft(fmtSI(value, unit));
            setError(null);
          }
        }}
        aria-invalid={error !== null}
        className={`w-full rounded border px-2 py-1 font-mono ${error ? 'border-red-400' : 'border-slate-300'}`}
      />
      {error && <span className="block text-xs text-red-600">{error}</span>}
    </label>
  );
}

function PlotButtons({ id }: { id: string }) {
  const probes = useCircuitStore((s) => s.probes);
  const addProbe = useCircuitStore((s) => s.addProbe);
  const removeProbe = useCircuitStore((s) => s.removeProbe);
  const full = probes.length >= MAX_PROBES;
  return (
    <div className="flex items-center gap-2">
      {(['V', 'I'] as Quantity[]).map((q) => {
        const probe = { id, q };
        const on = probes.some((p) => sameProbe(p, probe));
        return (
          <button
            key={q}
            type="button"
            aria-pressed={on}
            disabled={!on && full}
            onClick={() => (on ? removeProbe(probe) : addProbe(probe))}
            title={!on && full ? 'The scope already has 3 traces' : undefined}
            className={`rounded border px-3 py-1 disabled:opacity-40 ${
              on ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-300 hover:bg-slate-100'
            }`}
          >
            {on ? `Plotting ${q}` : `Plot ${q}`}
          </button>
        );
      })}
    </div>
  );
}

const VERDICT_TEXT = { correct: 'Correct', close: 'Close', off: 'Not quite' } as const;
const VERDICT_STYLE = {
  correct: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  close: 'border-amber-200 bg-amber-50 text-amber-900',
  off: 'border-red-200 bg-red-50 text-red-800',
} as const;

interface PredictPanelProps {
  el: CircuitElement;
  result: SolveResult;
  wireI: Record<string, number>;
  art: { v: boolean; i: boolean };
  artifacts: Artifacts;
}

/** Predict the voltage across or current through the selected part, then see how close you were. */
function PredictPanel({ el, result, wireI, art, artifacts }: PredictPanelProps) {
  const predictions = useCircuitStore((s) => s.predictions);
  const submitPrediction = useCircuitStore((s) => s.submitPrediction);
  const elements = useCircuitStore((s) => s.elements);
  const mode = useCircuitStore((s) => s.mode);
  const sim = useCircuitStore((s) => s.sim);
  const defaultQ: Quantity = el.type === 'AM' || el.type === 'W' || el.type === 'SW' ? 'I' : 'V';
  const [q, setQ] = useState<Quantity>(defaultQ);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const unit = q === 'V' ? UNIT.V : UNIT.I;
  // One try per quantity, so the score cannot be raised by resubmitting a revealed value.
  const locked = predictionKey(el.id, q) in predictions;
  // After Reveal all the answers have been seen, so predicting waits for a new circuit.
  const closed = useCircuitStore((s) => s.revealAll || s.revealedThisRound);

  const valueIn = (r: SolveResult, wires: Record<string, number>, quantity: Quantity): number | null => {
    if (!r.ok) return null;
    if (quantity === 'V') return r.elV[el.id] ?? null;
    return r.elI[el.id] ?? wires[el.id] ?? null;
  };
  const actualOf = (quantity: Quantity): number | null => {
    const now = valueIn(result, wireI, quantity);
    if (now === null || mode !== 'tran') return now;
    const finer = sim.finerInstant(elements).result;
    const f = valueIn(finer, wireCurrents(elements, finer), quantity);
    return f === null ? now : gradedReading(now, f);
  };

  const submit = () => {
    if (locked || closed) return;
    const predicted = parseSI(draft, unit);
    if (!Number.isFinite(predicted)) {
      setError('Could not read that. Try 6, 3m, or -2.5.');
      return;
    }
    if (q === 'V' ? art.v : art.i) {
      setError('This value is not defined right now (an ideal part is doing the impossible). See the warning above.');
      return;
    }
    const actual = actualOf(q);
    if (actual === null) {
      setError('The circuit has no solution yet. Fix the problem shown above first.');
      return;
    }
    setError(null);
    const h = mode === 'tran' ? sim.dt * INSTANT_FACTOR : null;
    const zero = isZeroEnough(predicted, actual, zeroFloor(el, q, elements, result, (id) => flagsFor(artifacts, id), h));
    submitPrediction(el.id, q, predicted, zero ? 0 : actual, mode === 'tran' ? sim.t : null);
  };

  const done = (['V', 'I'] as Quantity[])
    .map((quantity) => ({ quantity, p: predictions[predictionKey(el.id, quantity)] }))
    .filter((x) => x.p);

  return (
    <section className="space-y-2 rounded border border-violet-200 bg-violet-50/60 p-3" aria-label="Prediction">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-violet-900">Predict</span>
        <div className="flex overflow-hidden rounded border border-violet-300 text-xs" role="group" aria-label="Quantity">
          {(['V', 'I'] as Quantity[]).map((x) => (
            <button
              key={x}
              type="button"
              aria-pressed={q === x}
              onClick={() => setQ(x)}
              className={`px-2 py-0.5 ${q === x ? 'bg-violet-700 text-white' : 'bg-white text-violet-800'}`}
            >
              {x === 'V' ? 'Voltage' : 'Current'}
            </button>
          ))}
        </div>
      </div>
      {closed && !locked ? (
        <p className="text-xs text-violet-900">
          The answers were revealed, so predictions are closed. Change the circuit or press Reset to predict again.
        </p>
      ) : locked ? (
        <p className="text-xs text-violet-900">
          You have predicted the {q === 'V' ? 'voltage' : 'current'} for this part. Try the other quantity, or change the
          circuit to predict again.
        </p>
      ) : (
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder={q === 'V' ? 'e.g. 6 or 4.5' : 'e.g. 3m or 0.2'}
            aria-label={`Your prediction for the ${q === 'V' ? 'voltage' : 'current'} in ${unit}`}
            className="min-w-0 flex-1 rounded border border-violet-300 bg-white px-2 py-1 font-mono"
          />
          <span className="self-center font-mono text-slate-500">{unit}</span>
          <button type="button" onClick={submit} className="rounded bg-violet-700 px-3 py-1 text-white hover:bg-violet-800">
            Check
          </button>
        </div>
      )}
      {error && <p className="text-xs text-red-700">{error}</p>}
      {done.map(({ quantity, p }) => {
        const g = gradePrediction(p!.predicted, p!.actual);
        const u = quantity === 'V' ? UNIT.V : UNIT.I;
        const what = quantity === 'V' ? 'voltage' : 'current';
        return (
          <div
            key={quantity}
            className={`rounded border px-2 py-1.5 text-xs ${VERDICT_STYLE[g.verdict]}`}
            data-testid={`grade-${quantity}`}
          >
            <p className="font-semibold">
              {g.wrongSign && g.verdict === 'correct'
                ? 'Right size, wrong sign'
                : g.wrongSign && g.verdict === 'close'
                  ? 'Close in size, wrong sign'
                  : VERDICT_TEXT[g.verdict]}
              {g.errorPct !== null && ` (size ${fmtPct(g.errorPct)}% off)`}
            </p>
            <p>
              You said {fmtSI(p!.predicted, u)}. The {what}
              {p!.t !== null && ` at t = ${fmtSI(p!.t, 's', 4)}`} is {fmtReading(p!.actual, u)}.
            </p>
            {g.wrongSign && (
              <p>
                The sign is opposite: {quantity === 'V' ? 'the other end is at the higher voltage.' : 'the current flows the other way.'}
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
