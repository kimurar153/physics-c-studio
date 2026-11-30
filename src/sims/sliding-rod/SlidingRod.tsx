import { useState } from 'react';
import { fmtSI } from '../../sim/units';
import { Arrow, Drawing, PlayButtons, Readings, SimLayout, Slider } from '../shared';
import { useClock } from '../useClock';
import { W } from '../view';
import { rodState, terminalSpeed, timeConstant, type Rod } from './model';

const H = 380;
/** Real seconds one run takes to play. */
const RUN = 8;

export default function SlidingRod() {
  const [rod, setRod] = useState<Rod>({ B: 0.5, L: 0.4, R: 0.2, m: 0.1, F: 0.2, v0: 0 });
  const free = rod.B === 0;
  const tau = timeConstant(rod);
  const end = free ? 3 : 5 * tau;
  const clock = useClock(end / RUN, end);
  const { t } = clock;
  const s = rodState(rod, t);
  const vt = terminalSpeed(rod);

  const set = (patch: Partial<Rod>) => {
    setRod({ ...rod, ...patch });
    clock.rewind();
  };

  // Both forces to one scale: the largest force of the run is 60 units long.
  const perNewton = 60 / Math.max(rod.F, rodState(rod, 0).drag, 1e-12);
  const left = 60;
  const right = W - 40;
  const xEnd = Math.max(rodState(rod, end).x, 1e-9);
  const X = left + 20 + (s.x / xEnd) * (right - left - 60);
  const railTop = 40;
  const railBottom = railTop + 60 + 130 * rod.L;
  const mid = (railTop + railBottom) / 2;
  // v(t) graph.
  const gTop = 235;
  const gBottom = H - 28;
  const vMax = Math.max(rod.v0, free ? rodState(rod, end).v : vt, 1e-9) * 1.1;
  const gx = (time: number) => left + (time / end) * (right - left);
  const gy = (v: number) => gBottom - (v / vMax) * (gBottom - gTop);
  const curve = Array.from({ length: 101 }, (_, k) => (end * k) / 100).map((x) => `${gx(x).toFixed(1)},${gy(rodState(rod, x).v).toFixed(1)}`);

  return (
    <SimLayout
      drawing={
        <Drawing label="Rod sliding on rails" h={H}>
          {!free &&
            Array.from({ length: 12 * 3 }, (_, k) => {
              const x = left + 20 + (k % 12) * 45;
              const y = railTop + ((Math.floor(k / 12) + 0.5) * (railBottom - railTop)) / 3;
              return <path key={k} d={`M${x - 4} ${y - 4}l8 8m0 -8l-8 8`} stroke="#cbd5e1" />;
            })}
          <path d={`M${right} ${railTop}H${left}V${railBottom}H${right}`} fill="none" stroke="#334155" strokeWidth={3} />
          <rect x={left - 7} y={mid - 16} width={14} height={32} fill="white" stroke="#334155" strokeWidth={2} />
          <text x={left - 14} y={mid} textAnchor="end" dominantBaseline="central" fontSize={13}>
            R
          </text>
          <line x1={X} x2={X} y1={railTop - 6} y2={railBottom + 6} stroke="#b45309" strokeWidth={7} strokeLinecap="round" />
          {rod.F > 0 && <Arrow from={{ x: X, y: mid - 14 }} dx={rod.F * perNewton} dy={0} color="#059669" width={3} />}
          {s.drag > 0 && <Arrow from={{ x: X, y: mid + 14 }} dx={-s.drag * perNewton} dy={0} color="#dc2626" width={3} />}
          {/* Field into the page, motion to the right: F = qv x B drives current up the rod, so the loop runs counterclockwise. */}
          {s.I > 0 && <Arrow from={{ x: X + 12, y: mid + 26 }} dx={0} dy={-52} color="#2563eb" width={2.5} />}
          <line x1={left} x2={right} y1={gBottom} y2={gBottom} stroke="#334155" />
          <line x1={left} x2={left} y1={gTop} y2={gBottom} stroke="#334155" />
          {!free && <line x1={left} x2={right} y1={gy(vt)} y2={gy(vt)} stroke="#f97316" strokeWidth={1.5} strokeDasharray="7 5" />}
          <polyline points={curve.join(' ')} fill="none" stroke="#2563eb" strokeWidth={2} />
          <circle cx={gx(t)} cy={gy(s.v)} r={5} fill="#2563eb" />
          <text x={left - 8} y={gTop + 6} textAnchor="end" fontSize={12} fill="#475569">
            v
          </text>
          <text x={right} y={gBottom + 18} textAnchor="end" fontSize={12} fill="#475569">
            t, up to {fmtSI(end, 's')}
          </text>
        </Drawing>
      }
      side={
        <>
          <Slider label="Field B, into the page" value={rod.B} min={0} max={1} step={0.1} show={fmtSI(rod.B, 'T')} onChange={(B) => set({ B })} />
          <Slider label="Rod length" value={rod.L * 100} min={20} max={80} step={5} show={`${Math.round(rod.L * 100)} cm`} onChange={(v) => set({ L: v / 100 })} />
          <Slider label="Resistance" value={rod.R} min={0.1} max={1} step={0.1} show={fmtSI(rod.R, 'Ω')} onChange={(R) => set({ R })} />
          <Slider label="Rod mass" value={rod.m * 1000} min={20} max={300} step={10} show={`${Math.round(rod.m * 1000)} g`} onChange={(v) => set({ m: v / 1000 })} />
          <Slider label="Pull" value={rod.F} min={0} max={1} step={0.05} show={fmtSI(rod.F, 'N')} onChange={(F) => set({ F })} />
          <Slider label="Starting speed" value={rod.v0} min={0} max={5} step={0.5} show={fmtSI(rod.v0, 'm/s')} onChange={(v0) => set({ v0 })} />
          <PlayButtons clock={clock} />
          <Readings
            rows={[
              ['Time', fmtSI(t, 's'), 'rod-clock'],
              ['Speed', fmtSI(s.v, 'm/s'), 'rod-v'],
              ['EMF = BLv', fmtSI(s.emf, 'V')],
              ['Current', fmtSI(s.I, 'A')],
              ['Magnetic drag', fmtSI(s.drag, 'N')],
              ['Terminal speed', free ? (rod.F > 0 ? 'none' : fmtSI(rod.v0, 'm/s')) : fmtSI(vt, 'm/s'), 'rod-vt'],
              ['Time constant', free ? '—' : fmtSI(tau, 's')],
              ['Work by pull', fmtSI(s.work, 'J')],
              ['Kinetic energy', fmtSI(s.kinetic, 'J')],
              ['Heat in R', fmtSI(s.heat, 'J')],
            ]}
          />
        </>
      }
      note="Green is your pull, red the magnetic drag, and blue the induced current, which by Lenz's law flows so that the drag opposes the motion. The work done by the pull equals the gain in kinetic energy plus the heat. The two force arrows share a scale. No friction, and the loop's own inductance is ignored. Each run lasts five time constants (3 s with no field), and the track is drawn to fit the distance covered. Changing a slider restarts the run."
    />
  );
}
