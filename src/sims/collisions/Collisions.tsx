import { useState } from 'react';
import { fmtSI } from '../../sim/units';
import { Arrow, Drawing, PlayButtons, Readings, SimLayout, Slider } from '../shared';
import { useClock } from '../useClock';
import { kg, W } from '../view';
import { afterCollision, centerOfMassVelocity, collisionTime, kinetic, momentum, positionsAt, runEnd, type Carts } from './model';

const H = 190;
const TRACK = 8; // m
const WIDTH = 0.6; // cart length, m
const START = { x1: 0.5, x2: 3.5 };
const MAX = 6; // s, the longest run

export default function Collisions() {
  const [c, setC] = useState<Carts>({ m1: 2, m2: 1, v1: 2, v2: 0, e: 1 });
  // The run stops when a cart reaches an end of the track.
  const end = runEnd(c, START.x1, START.x2, WIDTH, TRACK, MAX);
  const clock = useClock(1, end);
  const { t } = clock;
  const set = (patch: Partial<Carts>) => {
    setC({ ...c, ...patch });
    clock.reset();
  };
  const pos = positionsAt(c, START.x1, START.x2, WIDTH, t);
  const { u1, u2 } = afterCollision(c);
  const hits = collisionTime(START.x2 - START.x1 - WIDTH, c.v1, c.v2) <= end;
  const [w1, w2] = pos.after ? [u1, u2] : [c.v1, c.v2];
  const vcm = centerOfMassVelocity(c);
  const xcm = (c.m1 * (START.x1 + WIDTH / 2) + c.m2 * (START.x2 + WIDTH / 2)) / (c.m1 + c.m2) + vcm * t;

  // 100 units on each side for a velocity arrow at an end of the track: up to 7 m/s at 13 units each.
  const s = (W - 200) / TRACK;
  const X = (x: number) => 100 + x * s;
  const ground = 120;
  const cart = (x: number, m: number, v: number, color: string, label: string) => {
    const h = 22 + 10 * m;
    return (
      <g>
        <rect x={X(x)} y={ground - h} width={WIDTH * s} height={h} rx={4} fill={color} />
        <text x={X(x + WIDTH / 2)} y={ground - h / 2 + 4} fontSize={12} fill="white" textAnchor="middle">
          {label}
        </text>
        <Arrow from={{ x: X(x + WIDTH / 2), y: ground - h - 12 }} dx={v * 13} dy={0} color="#0f172a" width={2} />
      </g>
    );
  };

  return (
    <SimLayout
      drawing={
        <Drawing label="Two carts on a track" h={H}>
          <line x1={X(0)} x2={X(TRACK)} y1={ground} y2={ground} stroke="#334155" strokeWidth={3} />
          {Array.from({ length: TRACK + 1 }, (_, k) => (
            <text key={k} x={X(k)} y={ground + 16} fontSize={10} fill="#64748b" textAnchor="middle">
              {k} m
            </text>
          ))}
          {cart(pos.x1, c.m1, w1, '#2563eb', '1')}
          {cart(pos.x2, c.m2, w2, '#dc2626', '2')}
          <path d={`M${X(xcm)} ${ground + 22}l-7 12h14z`} fill="#f97316" />
          <text x={X(xcm)} y={ground + 50} fontSize={11} fill="#f97316" textAnchor="middle">
            center of mass
          </text>
        </Drawing>
      }
      side={
        <>
          <Slider label="Mass 1" value={c.m1} min={0.5} max={4} step={0.5} show={kg(c.m1)} onChange={(m1) => set({ m1 })} />
          <Slider label="Mass 2" value={c.m2} min={0.5} max={4} step={0.5} show={kg(c.m2)} onChange={(m2) => set({ m2 })} />
          <Slider label="Velocity 1" value={c.v1} min={0} max={3} step={0.5} show={fmtSI(c.v1, 'm/s')} onChange={(v1) => set({ v1 })} />
          <Slider label="Velocity 2" value={c.v2} min={-2} max={2} step={0.5} show={fmtSI(c.v2, 'm/s')} onChange={(v2) => set({ v2 })} />
          <Slider
            label="Bounciness e"
            value={c.e}
            min={0}
            max={1}
            step={0.1}
            show={c.e === 1 ? '1 (elastic)' : c.e === 0 ? '0 (stick)' : c.e.toFixed(1)}
            onChange={(e) => set({ e })}
          />
          <PlayButtons clock={clock} />
          <Readings
            rows={[
              ['Time', fmtSI(t, 's'), 'carts-clock'],
              ['Velocities after', hits ? `${fmtSI(u1, 'm/s')}, ${fmtSI(u2, 'm/s')}` : 'no collision in this run', 'carts-after'],
              ['Momentum before', fmtSI(momentum(c.m1, c.v1, c.m2, c.v2), 'kg·m/s'), 'carts-p0'],
              ['Momentum after', hits ? fmtSI(momentum(c.m1, u1, c.m2, u2), 'kg·m/s') : '—', 'carts-p1'],
              ['KE before', fmtSI(kinetic(c.m1, c.v1, c.m2, c.v2), 'J'), 'carts-k0'],
              ['KE after', hits ? fmtSI(kinetic(c.m1, u1, c.m2, u2), 'J') : '—', 'carts-k1'],
              ['Center of mass velocity', fmtSI(vcm, 'm/s')],
            ]}
          />
        </>
      }
      note="A level track with no friction; + is to the right. The run stops when a cart reaches an end of the track. Bounciness e is the separating speed divided by the closing speed: 1 is elastic, 0 means the carts stick together. Momentum is the same before and after for every e; kinetic energy is too only when e = 1. The center of mass moves at a steady speed, even through the collision. Arrows show velocity."
    />
  );
}
