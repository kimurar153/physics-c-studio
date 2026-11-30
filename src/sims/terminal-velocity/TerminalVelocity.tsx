import { useState } from 'react';
import { fmtSI } from '../../sim/units';
import { G } from '../constants';
import { MiniPlot } from '../plot';
import { kg, niceCeil } from '../view';
import { Arrow, Drawing, PlayButtons, Readings, SimLayout, Slider } from '../shared';
import { useClock } from '../useClock';
import { fallAt, terminalSpeed, timeConstant, type Faller } from './model';

const H = 300;
/** Real seconds one run takes. */
const RUN = 8;

export default function TerminalVelocity() {
  const [f, setF] = useState<Faller>({ m: 0.5, b: 0.25, v0: 0, g: G });
  const tau = timeConstant(f);
  const vt = terminalSpeed(f);
  const end = 5 * tau;
  const clock = useClock(end / RUN, end);
  const { t } = clock;
  const s = fallAt(f, t);
  const set = (patch: Partial<Faller>) => {
    setF({ ...f, ...patch });
    clock.reset();
  };

  // Both forces on one scale: the larger of the weight and the starting drag is 90 units long.
  const perN = 90 / Math.max(s.weight, fallAt(f, 0).drag);
  const cx = 90;
  const cy = H / 2;
  const vMax = niceCeil(Math.max(vt, f.v0) * 1.1);
  // Streaks behind the object move up as it falls, at most 60 units per real second, so they show
  // how fast it is going without strobing at high speeds.
  const shift = ((t / (end / RUN)) * 60 * (s.v / Math.max(vt, f.v0))) % 40;

  return (
    <SimLayout
      drawing={
        <Drawing label="Falling object with drag" h={H}>
          <rect x={30} y={10} width={120} height={H - 20} fill="#f1f5f9" />
          {Array.from({ length: 8 }, (_, k) => (
            <line key={k} x1={40} x2={140} y1={10 + ((k * 40 - shift + 400) % 320)} y2={10 + ((k * 40 - shift + 400) % 320)} stroke="#e2e8f0" />
          ))}
          <Arrow from={{ x: cx, y: cy }} dx={0} dy={s.weight * perN} color="#2563eb" width={3} />
          <Arrow from={{ x: cx, y: cy }} dx={0} dy={-s.drag * perN} color="#dc2626" width={3} />
          <circle cx={cx} cy={cy} r={16} fill="#475569" />
          <text x={cx + 22} y={cy + 60} fontSize={12} fill="#2563eb">
            weight
          </text>
          <text x={cx + 22} y={cy - 50} fontSize={12} fill="#dc2626">
            drag
          </text>
          <MiniPlot
            x={210}
            y={12}
            w={410}
            h={120}
            t1={end}
            lo={0}
            hi={vMax}
            unit="m/s"
            title="speed, down"
            now={t}
            series={[
              { f: (x) => fallAt(f, x).v, color: '#2563eb' },
              { f: () => vt, color: '#f97316', dashed: true, reference: true },
            ]}
          />
          <MiniPlot
            x={210}
            y={162}
            w={410}
            h={110}
            t1={end}
            lo={Math.min(0, fallAt(f, 0).a)}
            hi={Math.max(f.g, 1)}
            unit="m/s²"
            title="acceleration, down"
            now={t}
            series={[{ f: (x) => fallAt(f, x).a, color: '#7c3aed' }]}
          />
        </Drawing>
      }
      side={
        <>
          <Slider label="Mass" value={f.m} min={0.1} max={2} step={0.1} show={kg(f.m)} onChange={(m) => set({ m })} />
          <Slider label="Drag constant b" value={f.b} min={0.05} max={1} step={0.05} show={`${f.b.toFixed(2)} kg/s`} onChange={(b) => set({ b })} />
          <Slider label="Starting speed, down" value={f.v0} min={0} max={30} step={1} show={fmtSI(f.v0, 'm/s')} onChange={(v0) => set({ v0 })} />
          <PlayButtons clock={clock} />
          <Readings
            rows={[
              ['Time', fmtSI(t, 's'), 'fall-clock'],
              ['Speed', fmtSI(s.v, 'm/s'), 'fall-v'],
              ['Acceleration', fmtSI(s.a, 'm/s²')],
              ['Weight', fmtSI(s.weight, 'N')],
              ['Drag = bv', fmtSI(s.drag, 'N')],
              ['Distance fallen', fmtSI(s.y, 'm')],
              ['Terminal speed', fmtSI(vt, 'm/s'), 'fall-vt'],
              ['Time constant m/b', fmtSI(tau, 's'), 'fall-tau'],
            ]}
          />
        </>
      }
      note="Drag here is proportional to speed, F = bv, pointing up while the object falls. The two force arrows share one scale. When drag equals the weight the net force is zero and the speed stops changing: that is the terminal speed mg/b (dashed). Each run lasts five time constants."
    />
  );
}
