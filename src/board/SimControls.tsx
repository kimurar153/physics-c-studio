import { fmtSI } from '../sim/units';
import { SPEEDS, STEPS_PER_SECOND_AT_1X, useCircuitStore } from '../store/circuitStore';

const btn = 'rounded border border-slate-300 bg-white px-3 py-1 text-sm hover:bg-slate-100 disabled:opacity-40';

export function SimControls() {
  const mode = useCircuitStore((s) => s.mode);
  const running = useCircuitStore((s) => s.running);
  const speed = useCircuitStore((s) => s.speed);
  const dt = useCircuitStore((s) => s.dt);
  const intact = useCircuitStore((s) => s.intact);
  const sim = useCircuitStore((s) => s.sim);
  useCircuitStore((s) => s.simTick); // re-render as the clock advances
  const { setMode, play, pause, advance, resetSim, setSpeed } = useCircuitStore.getState();

  const simPerSecond = dt * STEPS_PER_SECOND_AT_1X * speed;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
      <div className="flex overflow-hidden rounded border border-slate-300 text-sm" role="group" aria-label="Solve mode">
        {(
          [
            ['dc', 'DC steady state'],
            ['tran', 'Time'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
            className={`px-3 py-1 ${mode === m ? 'bg-slate-900 text-white' : 'bg-white hover:bg-slate-100'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === 'tran' ? (
        <>
          {running ? (
            <button type="button" className={btn} onClick={pause}>
              Pause
            </button>
          ) : (
            <button type="button" className={`${btn} border-emerald-600 text-emerald-700`} onClick={play}>
              Play
            </button>
          )}
          <button type="button" className={btn} onClick={() => advance(1)} disabled={running} title={`Advance ${fmtSI(dt, 's')}`}>
            Step
          </button>
          <button type="button" className={btn} onClick={resetSim}>
            Reset
          </button>
          <label className="flex items-center gap-1 text-sm text-slate-600">
            Speed
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="rounded border border-slate-300 px-1 py-0.5"
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
          <span className="ml-auto font-mono text-sm" data-testid="sim-clock">
            t = {fmtSI(sim.t, 's', 4)}
          </span>
          <span
            className="text-xs text-slate-500"
            title={
              intact
                ? 'Time step chosen for this preset.'
                : 'Time step chosen automatically: about 1/100 of the fastest time constant in the circuit.'
            }
          >
            (step {fmtSI(dt, 's')}{intact ? '' : ', auto'} · {fmtSI(simPerSecond, 's')} of circuit time per second)
          </span>
        </>
      ) : (
        <span className="text-xs text-slate-500">
          Shows the circuit after it has settled, with capacitors that started uncharged. Switch to Time to watch capacitors and inductors change.
        </span>
      )}
    </div>
  );
}
