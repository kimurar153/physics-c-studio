import { useState } from 'react';
import { fmtSI } from '../../sim/units';
import { G } from '../constants';
import { Drawing, PlayButtons, SimLayout, Slider } from '../shared';
import { useClock } from '../useClock';
import { W } from '../view';
import { distanceAt, minFriction, rollingAcceleration, rotationalFraction, SHAPES, speedAtBottom, timeDown, type ShapeId } from './model';

const L = 2; // incline length, m
const LANE = 74;
const ORDER: ShapeId[] = ['block', 'sphere', 'disk', 'shell', 'hoop'];
const R = 10; // drawn radius

export default function Rolling() {
  const [angle, setAngle] = useState(20);
  const slowest = Math.max(...ORDER.map((id) => timeDown(SHAPES[id].beta, angle, L, G)));
  const clock = useClock(0.5, slowest);
  const { t } = clock;
  const rad = (angle * Math.PI) / 180;
  const len = 360;
  const dx = len * Math.cos(rad);
  const dy = len * Math.sin(rad);
  // Each lane's incline is scaled to fit its height, so steep angles stay on screen.
  const k = Math.min(1, (LANE - 22) / dy);

  return (
    <SimLayout
      drawing={
        <Drawing label="Rolling race down an incline" h={LANE * ORDER.length + 10}>
          {ORDER.map((id, i) => {
            const { beta, name } = SHAPES[id];
            const top = { x: 20, y: i * LANE + 14 };
            const bottom = { x: top.x + dx * k, y: top.y + dy * k };
            const d = distanceAt(beta, angle, L, G, t);
            const f = d / L;
            const c = { x: top.x + (bottom.x - top.x) * f, y: top.y + (bottom.y - top.y) * f };
            // Center sits R above the surface, along the normal.
            const n = { x: Math.sin(rad) * R, y: -Math.cos(rad) * R };
            const spin = (f * len * k) / R; // angle turned, rad: the drawn distance over the drawn radius
            const done = d >= L;
            return (
              <g key={id} data-testid={`lane-${id}`}>
                <line x1={top.x} y1={top.y} x2={bottom.x} y2={bottom.y} stroke="#334155" strokeWidth={2} />
                <line x1={bottom.x} y1={bottom.y} x2={W - 220} y2={bottom.y} stroke="#cbd5e1" />
                {id === 'block' ? (
                  <rect
                    x={-R}
                    y={-2 * R}
                    width={2 * R}
                    height={2 * R}
                    fill="#64748b"
                    transform={`translate(${c.x} ${c.y}) rotate(${angle})`}
                  />
                ) : (
                  <g transform={`translate(${c.x + n.x} ${c.y + n.y})`}>
                    <circle r={R} fill={id === 'hoop' || id === 'shell' ? 'white' : '#94a3b8'} stroke="#0f172a" strokeWidth={id === 'hoop' ? 3 : 1.5} />
                    <line x1={0} y1={0} x2={R * Math.cos(spin)} y2={R * Math.sin(spin)} stroke="#0f172a" strokeWidth={2} />
                  </g>
                )}
                <text x={W - 210} y={top.y + 12} fontSize={12} fill="#334155">
                  {name}
                </text>
                <text x={W - 210} y={top.y + 28} fontSize={11} fill="#64748b">
                  {SHAPES[id].inertia}
                </text>
                {done && (
                  <text x={W - 210} y={top.y + 44} fontSize={11} fill="#059669">
                    down in {fmtSI(timeDown(beta, angle, L, G), 's')}
                  </text>
                )}
              </g>
            );
          })}
        </Drawing>
      }
      side={
        <>
          <Slider
            label="Incline angle"
            value={angle}
            min={5}
            max={45}
            step={1}
            show={`${angle}°`}
            onChange={(v) => {
              setAngle(v);
              clock.reset();
            }}
          />
          <PlayButtons clock={clock} />
          <p className="text-sm">
            Time <span className="font-mono" data-testid="roll-clock">{fmtSI(t, 's')}</span>
          </p>
          <table className="w-full text-right text-xs" data-testid="roll-table">
            <thead className="text-slate-500">
              <tr>
                <th className="text-left font-normal">Object</th>
                <th className="font-normal">a (m/s²)</th>
                <th className="font-normal">t (s)</th>
                <th className="font-normal">v (m/s)</th>
                <th className="font-normal">μ min</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {ORDER.map((id) => {
                const { beta, name } = SHAPES[id];
                return (
                  <tr key={id}>
                    <td className="py-0.5 pr-1 text-left font-sans">{name}</td>
                    <td>{rollingAcceleration(beta, angle, G).toFixed(2)}</td>
                    <td>{timeDown(beta, angle, L, G).toFixed(2)}</td>
                    <td>{speedAtBottom(beta, angle, L, G).toFixed(2)}</td>
                    <td>{beta === 0 ? '0' : minFriction(beta, angle).toFixed(3)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-xs text-slate-500">
            Rotational share of KE: sphere {Math.round(100 * rotationalFraction(2 / 5))}%, cylinder {Math.round(100 * rotationalFraction(1 / 2))}%, hollow
            sphere {Math.round(100 * rotationalFraction(2 / 3))}%, hoop {Math.round(100 * rotationalFraction(1))}%.
          </p>
        </>
      }
      note="t is the time to reach the bottom, v the speed there, and μ min the least static friction coefficient that keeps it rolling. Each object starts from rest at the top of a 2 m incline and rolls without slipping (the block slides with no friction). The mass and radius cancel out: only the shape, I = βmR², matters. Each lane is drawn shorter so steep inclines fit; the times are for the full 2 m. Runs play at half speed."
    />
  );
}
