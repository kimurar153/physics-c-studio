import { useState } from 'react';
import { fmtSI } from '../../sim/units';
import { G } from '../constants';
import { kg } from '../view';
import { Arrow, Drawing, PlayButtons, Readings, SimLayout, Slider } from '../shared';
import { useClock } from '../useClock';
import { acceleration, atwoodAt, pulleyInertia, tensions, timeToMove, type Atwood as Machine } from './model';

const H = 360;
/** How far the blocks can move before one reaches the floor, m. */
const TRAVEL = 0.8;
const PX = 120; // SVG units per meter

export default function Atwood() {
  const [s, setS] = useState<Machine>({ m1: 1, m2: 2, M: 2, R: 0.1, g: G });
  const tEnd = timeToMove(s, TRAVEL);
  const end = Number.isFinite(tEnd) ? tEnd : 3;
  const clock = useClock(0.5, end);
  const { t } = clock;
  const st = atwoodAt(s, t);
  const a = acceleration(s);
  const { T1, T2 } = tensions(s);
  const set = (patch: Partial<Machine>) => {
    setS({ ...s, ...patch });
    clock.reset();
  };

  const cx = 200;
  const cy = 50;
  const r = 34;
  const floor = H - 20;
  // Both blocks start level, 0.8 m up, so either one can fall 0.8 m to the floor. These are the
  // bottoms of the blocks.
  const y2 = floor - (TRAVEL - st.d) * PX;
  const y1 = floor - (TRAVEL + st.d) * PX;
  const block = (x: number, bottom: number, m: number, color: string, label: string, T: number) => {
    const side = 26 + 8 * m;
    const y = bottom - side;
    return (
      <g>
        <line x1={x} x2={x} y1={cy} y2={y} stroke="#334155" strokeWidth={1.5} />
        <rect x={x - side / 2} y={y} width={side} height={side} fill={color} />
        <text x={x} y={y + side / 2 + 4} fontSize={12} fill="white" textAnchor="middle">
          {label}
        </text>
        <Arrow from={{ x: x + side / 2 + 8, y: y + 2 }} dx={0} dy={-T * 3} color="#059669" width={2} />
        <Arrow from={{ x: x - side / 2 - 8, y: y + side / 2 }} dx={0} dy={m * s.g * 3} color="#2563eb" width={2} />
      </g>
    );
  };

  return (
    <SimLayout
      drawing={
        <Drawing label="Atwood machine with a massive pulley" h={H}>
          <line x1={120} x2={280} y1={floor} y2={floor} stroke="#334155" strokeWidth={2} />
          <line x1={cx} x2={cx} y1={8} y2={cy} stroke="#334155" strokeWidth={3} />
          {block(cx - r, y1, s.m1, '#7c3aed', '1', T1)}
          {block(cx + r, y2, s.m2, '#dc2626', '2', T2)}
          <circle cx={cx} cy={cy} r={r} fill={s.M > 0 ? '#94a3b8' : 'none'} stroke="#334155" strokeWidth={2} />
          <line x1={cx} y1={cy} x2={cx + r * Math.cos(st.angle)} y2={cy + r * Math.sin(st.angle)} stroke="#0f172a" strokeWidth={3} />
          <circle cx={cx} cy={cy} r={4} fill="#0f172a" />
          <text x={340} y={40} fontSize={12} fill="#059669">
            tension (green)
          </text>
          <text x={340} y={58} fontSize={12} fill="#2563eb">
            weight (blue), one scale
          </text>
          <text x={340} y={90} fontSize={12} fill="#334155">
            The pulley is a uniform disk.
          </text>
        </Drawing>
      }
      side={
        <>
          <Slider label="Mass 1" value={s.m1} min={0.5} max={3} step={0.1} show={kg(s.m1)} onChange={(m1) => set({ m1 })} />
          <Slider label="Mass 2" value={s.m2} min={0.5} max={3} step={0.1} show={kg(s.m2)} onChange={(m2) => set({ m2 })} />
          <Slider label="Pulley mass" value={s.M} min={0} max={4} step={0.5} show={kg(s.M)} onChange={(M) => set({ M })} />
          <PlayButtons clock={clock} />
          <Readings
            rows={[
              ['Time', fmtSI(t, 's'), 'atwood-clock'],
              ['Acceleration (2 down)', fmtSI(a, 'm/s²'), 'atwood-a'],
              ['Tension on 1', fmtSI(T1, 'N'), 'atwood-t1'],
              ['Tension on 2', fmtSI(T2, 'N'), 'atwood-t2'],
              ['Pulley I', `${Number(pulleyInertia(s).toFixed(4))} kg·m²`],
              ['Angular acceleration', fmtSI(a / s.R, 'rad/s²')],
              ['Velocity (2 down)', fmtSI(st.v, 'm/s')],
              ['KE of blocks', fmtSI(st.blocksKE, 'J')],
              ['KE of pulley', fmtSI(st.pulleyKE, 'J')],
              ['Gravitational PE released', fmtSI(st.released, 'J')],
            ]}
          />
        </>
      }
      note="The string does not slip, so the pulley turns with α = a/R and needs a net torque: the two tensions differ unless the pulley is massless. Its radius is 10 cm, but for a uniform disk the radius cancels out of a. No friction in the axle. Runs play at half speed and stop when a block has moved 80 cm."
    />
  );
}
