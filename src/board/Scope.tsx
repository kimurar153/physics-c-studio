import { useEffect, useMemo, useRef } from 'react';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { fmtSI, UNIT } from '../sim/units';
import type { Probe } from '../sim/simulation';
import { useCircuitStore } from '../store/circuitStore';
import { labelsFor, partInfo } from './boardModel';

const TRACE_COLORS = ['#2563eb', '#db2777', '#059669'];
const THEORY_COLOR = '#f97316';
const HEIGHT = 220;

const unitOf = (p: Probe) => (p.q === 'V' ? UNIT.V : UNIT.I);

export function Scope() {
  const mode = useCircuitStore((s) => s.mode);
  const probes = useCircuitStore((s) => s.probes);
  const elements = useCircuitStore((s) => s.elements);
  const sim = useCircuitStore((s) => s.sim);
  const tick = useCircuitStore((s) => s.simTick);
  const theory = useCircuitStore((s) => s.theory);
  const intact = useCircuitStore((s) => s.intact);
  const removeProbe = useCircuitStore((s) => s.removeProbe);
  const hidden = useCircuitStore((s) => s.predictMode && !s.revealAll);

  const labels = useMemo(() => labelsFor(elements), [elements]);
  const nameOf = (p: Probe) => {
    const el = elements.find((e) => e.id === p.id);
    const name = labels[p.id] ?? (el ? partInfo(el.type).name.toLowerCase() : '?');
    return `${p.q}(${name})`;
  };
  const names = probes.map(nameOf);

  // The analytic curve applies only to the unedited preset, plotted on its own probe.
  const theoryProbe =
    theory && intact ? probes.findIndex((p) => p.id === elements[theory.part]?.id && p.q === theory.quantity) : -1;
  const showTheory = theoryProbe >= 0;

  const boxRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<uPlot | null>(null);
  const configKey = JSON.stringify({ names, units: probes.map(unitOf), showTheory });

  // Build the chart when the set of traces changes.
  useEffect(() => {
    const box = boxRef.current;
    if (!box || hidden || mode !== 'tran' || probes.length === 0) return;
    const hasV = probes.some((p) => p.q === 'V');
    const hasI = probes.some((p) => p.q === 'I');
    const axisFmt = (unit: string) => (_u: uPlot, splits: number[]) => splits.map((v) => fmtSI(v, unit));

    const series: uPlot.Series[] = [
      { label: 't', value: (_u, v) => (v == null ? '—' : fmtSI(v, 's', 4)) },
      ...probes.map((p, i) => ({
        label: names[i],
        stroke: TRACE_COLORS[i],
        width: 2,
        scale: unitOf(p),
        value: (_u: uPlot, v: number | null) => (v == null ? '—' : fmtSI(v, unitOf(p))),
      })),
    ];
    if (showTheory) {
      const p = probes[theoryProbe];
      series.push({
        label: `Theory: ${theory!.label}`,
        stroke: THEORY_COLOR,
        // Drawn on top of the simulated trace: where they agree, you see orange dashes on blue.
        dash: [8, 6],
        width: 2,
        scale: unitOf(p),
        value: (_u, v) => (v == null ? '—' : fmtSI(v, unitOf(p))),
      });
    }

    const axes: uPlot.Axis[] = [{ values: axisFmt('s'), size: 40 }];
    if (hasV) axes.push({ scale: UNIT.V, values: axisFmt(UNIT.V), size: 64, stroke: '#334155' });
    if (hasI) axes.push({ scale: UNIT.I, values: axisFmt(UNIT.I), size: 64, side: hasV ? 1 : 3, stroke: '#334155' });

    const plot = new uPlot(
      {
        width: box.clientWidth,
        height: HEIGHT,
        series,
        axes,
        scales: { x: { time: false } },
        cursor: { drag: { x: false, y: false } },
      },
      [[], ...series.slice(1).map(() => [])],
      box,
    );
    plotRef.current = plot;
    const ro = new ResizeObserver(() => plot.setSize({ width: box.clientWidth, height: HEIGHT }));
    ro.observe(box);
    return () => {
      ro.disconnect();
      plot.destroy();
      plotRef.current = null;
    };
    // configKey captures everything about the series that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configKey, mode, hidden]);

  // Push new samples every simulation tick.
  useEffect(() => {
    const plot = plotRef.current;
    if (!plot) return;
    const { t, ys } = sim.samples;
    const data: uPlot.AlignedData = [t, ...ys];
    if (showTheory) data.push(t.map(theory!.f));
    plot.setData(data);
  }, [tick, sim, configKey, showTheory, theory, hidden]);

  if (mode !== 'tran') {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-500">
        Scope: switch to <b>Time</b> mode to plot voltages and currents as the circuit changes.
      </section>
    );
  }

  if (hidden) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-500" data-testid="scope-hidden">
        Scope is hidden in predict mode, because its curves would give the answers away. Choose <b>Reveal all</b> to
        see it.
      </section>
    );
  }

  return (
    <section className="light-island space-y-2 rounded-lg border border-slate-200 bg-white p-3" aria-label="Scope">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">Scope</span>
        {probes.map((p, i) => (
          <span key={`${p.id}:${p.q}`} className="flex items-center gap-1 rounded border border-slate-200 px-2 py-0.5">
            <span className="inline-block h-2 w-3 rounded" style={{ background: TRACE_COLORS[i] }} />
            {names[i]}
            <button
              type="button"
              aria-label={`Remove ${names[i]} from scope`}
              onClick={() => removeProbe(p)}
              className="ml-1 text-slate-400 hover:text-red-600"
            >
              ×
            </button>
          </span>
        ))}
        {probes.length === 0 && (
          <span className="text-slate-500">Select a part and press Plot V or Plot I to add a trace (up to 3).</span>
        )}
        {theory && !intact && (
          <span className="text-xs text-slate-400">Theory curve hidden because the preset was edited.</span>
        )}
      </div>
      <div ref={boxRef} data-testid="scope-plot" data-samples={sim.samples.t.length} data-traces={probes.length} />
    </section>
  );
}
