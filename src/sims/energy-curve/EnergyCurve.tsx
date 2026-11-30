import { useMemo, useState } from 'react';
import { fmtSI } from '../../sim/units';
import { Arrow, Choices, Drawing, PlayButtons, Readings, SimLayout, Slider } from '../shared';
import { useClock } from '../useClock';
import { niceCeil } from '../view';
import { CURVES, energy, MASS, trajectory, turningPoint, type CurveId } from './model';

const H = 320;
const STEP = 0.01;
/** Vertical range shown for each curve, J. */
const RANGE: Record<CurveId, [number, number]> = { spring: [-1, 16], 'double-well': [-0.5, 8], bond: [-3.5, 3] };
const START: Record<CurveId, number> = { spring: 1.5, 'double-well': 1.5, bond: 0.8 };

export default function EnergyCurve() {
  const [id, setId] = useState<CurveId>('double-well');
  const [x0, setX0] = useState(START['double-well']);
  const [v0, setV0] = useState(0);
  const c = CURVES[id];
  const E = energy(c, { x: x0, v: v0 });
  const left = turningPoint(c, E, x0, -1);
  const right = turningPoint(c, E, x0, 1);
  // Widen the view to show both turning points, and raise it to show E.
  const xLo = left === null ? c.x0 : Math.min(c.x0, left - 0.1);
  const xHi = right === null ? c.x1 : Math.max(c.x1, right + 0.1);
  const path = useMemo(() => trajectory(c, { x: x0, v: v0 }, 20, STEP, xLo, xHi), [c, x0, v0, xLo, xHi]);
  const end = (path.length - 1) * STEP;
  const clock = useClock(1, end);
  const k = Math.min(Math.round(clock.t / STEP), path.length - 1);
  const p = path[k];
  const U = c.U(p.x);
  const K = (MASS * p.v * p.v) / 2;
  const F = c.F(p.x);

  const lo = RANGE[id][0];
  const hi = Math.max(RANGE[id][1], niceCeil(E * 1.15));
  const gx0 = 50;
  const gw = 440;
  const X = (x: number) => gx0 + ((x - xLo) / (xHi - xLo)) * gw;
  const Y = (u: number) => 20 + (1 - (Math.min(Math.max(u, lo), hi) - lo) / (hi - lo)) * (H - 50);
  const curve = Array.from({ length: 241 }, (_, i) => xLo + ((xHi - xLo) * i) / 240)
    .map((x) => `${X(x).toFixed(1)},${Y(c.U(x)).toFixed(1)}`)
    .join(' ');
  const pick = (next: CurveId) => {
    setId(next);
    setX0(START[next]);
    setV0(0);
    clock.reset();
  };
  // Energy bars: K, U, and E from a common zero line.
  const bar = (v: number, x: number, color: string, label: string) => (
    <g>
      <rect x={x} y={Math.min(Y(0), Y(v))} width={30} height={Math.abs(Y(v) - Y(0))} fill={color} />
      <text x={x + 15} y={H - 8} fontSize={12} textAnchor="middle" fill="#334155">
        {label}
      </text>
    </g>
  );

  return (
    <SimLayout
      drawing={
        <Drawing label="Potential energy curve" h={H}>
          <line x1={gx0} x2={gx0 + gw} y1={Y(0)} y2={Y(0)} stroke="#94a3b8" />
          <polyline points={curve} fill="none" stroke="#0f172a" strokeWidth={2} />
          <line x1={gx0} x2={gx0 + gw} y1={Y(E)} y2={Y(E)} stroke="#f97316" strokeWidth={1.5} strokeDasharray="7 5" />
          {[left, right].map((tp, i) => tp !== null && <line key={i} x1={X(tp)} x2={X(tp)} y1={Y(E) - 8} y2={Y(E) + 8} stroke="#f97316" strokeWidth={2} />)}
          {Math.abs(F) > 1e-9 && <Arrow from={{ x: X(p.x), y: Y(U) + 18 }} dx={Math.sign(F) * 28} dy={0} color="#dc2626" width={2.5} />}
          <circle cx={X(p.x)} cy={Y(U)} r={8} fill="#2563eb" />
          <text x={gx0} y={14} fontSize={12} fill="#334155">
            U(x), with the total energy E dashed
          </text>
          <text x={gx0 + gw} y={H - 8} fontSize={11} fill="#64748b" textAnchor="end">
            x from {fmtSI(xLo, 'm')} to {fmtSI(xHi, 'm')}
          </text>
          <line x1={520} x2={630} y1={Y(0)} y2={Y(0)} stroke="#94a3b8" />
          {bar(K, 525, '#2563eb', 'K')}
          {bar(U, 560, '#059669', 'U')}
          {bar(E, 595, '#f97316', 'E')}
        </Drawing>
      }
      side={
        <>
          <Choices
            label="Curve"
            value={id}
            onChange={pick}
            options={[
              ['spring', 'Spring'],
              ['double-well', 'Double well'],
              ['bond', 'Bond'],
            ]}
          />
          <Slider
            label="Starting position"
            value={x0}
            min={c.x0 + 0.05}
            max={c.x1 - 0.05}
            step={0.05}
            show={fmtSI(x0, 'm')}
            onChange={(v) => {
              setX0(v);
              clock.reset();
            }}
          />
          <Slider
            label="Starting velocity"
            value={v0}
            min={-4}
            max={4}
            step={0.1}
            show={fmtSI(v0, 'm/s')}
            onChange={(v) => {
              setV0(v);
              clock.reset();
            }}
          />
          <PlayButtons clock={clock} />
          <Readings
            rows={[
              ['Time', fmtSI(clock.t, 's'), 'curve-clock'],
              ['x', fmtSI(p.x, 'm'), 'curve-x'],
              ['v', fmtSI(p.v, 'm/s')],
              ['K', fmtSI(K, 'J')],
              ['U', fmtSI(U, 'J')],
              ['E = K + U', fmtSI(E, 'J'), 'curve-e'],
              ['F = −dU/dx', fmtSI(F, 'N'), 'curve-f'],
              ['Turning points', `${left === null ? 'none (escapes)' : fmtSI(left, 'm')}, ${right === null ? 'none (escapes)' : fmtSI(right, 'm')}`, 'curve-turns'],
            ]}
          />
        </>
      }
      note="A 1 kg particle moves along x with no friction, so E stays fixed. It can only be where U ≤ E, and it turns around where U = E (orange ticks). The red arrow is the force, F = −dU/dx: it points downhill on the curve. The view widens to show both turning points. Runs stop after 20 s, or when the particle escapes."
    />
  );
}
