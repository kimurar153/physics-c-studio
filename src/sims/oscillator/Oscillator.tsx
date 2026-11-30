import { useMemo, useState } from 'react';
import { fmtSI } from '../../sim/units';
import { G } from '../constants';
import { MiniPlot } from '../plot';
import { kg, niceCeil } from '../view';
import { Choices, Drawing, PlayButtons, Readings, SimLayout, Slider } from '../shared';
import { useClock } from '../useClock';
import { exactPeriod, pendulumAt, smallAnglePeriod, smallAngleTheta, springAt, springPeriod, type Pendulum, type Spring } from './model';

const H = 330;
type Mode = 'spring' | 'simple' | 'rod';

function SpringView() {
  const [s, setS] = useState<Spring>({ m: 0.5, k: 50, A: 0.2 });
  const clock = useClock(1);
  const { t } = clock;
  const T = springPeriod(s);
  const q = springAt(s, t);
  const E = (s.k * s.A * s.A) / 2;
  const set = (patch: Partial<Spring>) => {
    setS({ ...s, ...patch });
    clock.reset();
  };
  // The block, drawn at 500 units per meter from its equilibrium point.
  const eq = 300;
  const bx = eq + q.x * 500;
  const coils = Array.from({ length: 13 }, (_, i) => `${40 + ((bx - 60) * i) / 12},${60 + (i % 2 ? -12 : 12) * (i > 0 && i < 12 ? 1 : 0)}`).join(' ');
  const span = 2 * T;
  const now = t % span;
  return (
    <SimLayout
      drawing={
        <Drawing label="Mass on a spring" h={H}>
          <line x1={36} x2={36} y1={30} y2={90} stroke="#334155" strokeWidth={4} />
          <line x1={36} x2={620} y1={90} y2={90} stroke="#cbd5e1" />
          <polyline points={coils} fill="none" stroke="#334155" strokeWidth={2} />
          <rect x={bx - 20} y={40} width={40} height={40} fill="#2563eb" />
          <line x1={eq} x2={eq} y1={95} y2={105} stroke="#64748b" />
          <text x={eq} y={118} fontSize={10} fill="#64748b" textAnchor="middle">
            x = 0
          </text>
          <MiniPlot x={50} y={140} w={260} h={160} t1={span} lo={-0.3} hi={0.3} unit="m" title="x(t)" now={now} series={[{ f: (x) => springAt(s, x).x, color: '#2563eb' }]} />
          <MiniPlot
            x={360}
            y={140}
            w={260}
            h={160}
            t1={span}
            lo={0}
            hi={niceCeil(E * 1.05)}
            unit="J"
            title="K (solid), U (dashed)"
            now={now}
            series={[
              { f: (x) => springAt(s, x).K, color: '#dc2626' },
              { f: (x) => springAt(s, x).U, color: '#059669', dashed: true },
            ]}
          />
        </Drawing>
      }
      side={
        <>
          <Slider label="Mass" value={s.m} min={0.1} max={2} step={0.1} show={kg(s.m)} onChange={(m) => set({ m })} />
          <Slider label="Spring constant" value={s.k} min={5} max={100} step={5} show={fmtSI(s.k, 'N/m')} onChange={(k) => set({ k })} />
          <Slider label="Amplitude" value={s.A * 100} min={5} max={25} step={1} show={`${Math.round(s.A * 100)} cm`} onChange={(v) => set({ A: v / 100 })} />
          <PlayButtons clock={clock} />
          <Readings
            rows={[
              ['Time', fmtSI(t, 's'), 'osc-clock'],
              ['x', fmtSI(q.x, 'm')],
              ['v', fmtSI(q.v, 'm/s')],
              ['Period 2π√(m/k)', fmtSI(T, 's'), 'osc-period'],
              ['Total energy', fmtSI(E, 'J'), 'osc-energy'],
            ]}
          />
        </>
      }
      note="No friction. Released from rest at x = A. The graphs show two periods and repeat. The period does not depend on the amplitude."
    />
  );
}

function PendulumView({ kind }: { kind: 'simple' | 'rod' }) {
  const [p, setP] = useState<Pendulum>({ kind, L: 1, m: 1, angle: 20, g: G });
  const clock = useClock(1);
  const { t } = clock;
  const T = exactPeriod(p);
  const T0 = smallAnglePeriod(p);
  const q = pendulumAt(p, t);
  const set = (patch: Partial<Pendulum>) => {
    setP({ ...p, ...patch });
    clock.reset();
  };
  const span = 2 * T;
  const now = t % span;
  // Two periods of the exact motion, sampled once and read back by the graphs.
  const samples = useMemo(() => Array.from({ length: 201 }, (_, i) => pendulumAt(p, (span * i) / 200, 400)), [p, span]);
  const at = (x: number) => samples[Math.min(200, Math.max(0, Math.round((x / span) * 200)))];
  const E = p.m * p.g * (kind === 'simple' ? p.L : p.L / 2) * (1 - Math.cos((p.angle * Math.PI) / 180));
  const th0 = (p.angle * Math.PI) / 180;

  // Centered, so the bob stays in view at any angle.
  const pivot = { x: 170, y: 185 };
  const len = 70 + 45 * p.L;
  const tip = { x: pivot.x + len * Math.sin(q.theta), y: pivot.y + len * Math.cos(q.theta) };
  return (
    <SimLayout
      drawing={
        <Drawing label={kind === 'simple' ? 'Simple pendulum' : 'Rod pendulum'} h={H + 40}>
          <line x1={pivot.x - 30} x2={pivot.x + 30} y1={pivot.y} y2={pivot.y} stroke="#334155" strokeWidth={4} />
          <line x1={pivot.x} y1={pivot.y} x2={pivot.x} y2={pivot.y + len + 20} stroke="#e2e8f0" strokeDasharray="4 4" />
          {kind === 'simple' ? (
            <>
              <line x1={pivot.x} y1={pivot.y} x2={tip.x} y2={tip.y} stroke="#334155" strokeWidth={1.5} />
              <circle cx={tip.x} cy={tip.y} r={14} fill="#2563eb" />
            </>
          ) : (
            <line x1={pivot.x} y1={pivot.y} x2={tip.x} y2={tip.y} stroke="#b45309" strokeWidth={10} strokeLinecap="round" />
          )}
          <circle cx={pivot.x} cy={pivot.y} r={4} fill="#0f172a" />
          <MiniPlot
            x={330}
            y={20}
            w={290}
            h={150}
            t1={span}
            lo={-th0 * 1.1}
            hi={th0 * 1.1}
            unit="rad"
            title="θ: exact (blue), small-angle (dashed)"
            now={now}
            series={[
              { f: (x) => at(x).theta, color: '#2563eb' },
              { f: (x) => smallAngleTheta(p, x), color: '#94a3b8', dashed: true, reference: true },
            ]}
          />
          <MiniPlot
            x={330}
            y={200}
            w={290}
            h={150}
            t1={span}
            lo={0}
            hi={niceCeil(E * 1.05)}
            unit="J"
            title="K (solid), U (dashed)"
            now={now}
            series={[
              { f: (x) => at(x).K, color: '#dc2626' },
              { f: (x) => at(x).U, color: '#059669', dashed: true },
            ]}
          />
        </Drawing>
      }
      side={
        <>
          <Slider label={kind === 'simple' ? 'String length' : 'Rod length'} value={p.L} min={0.2} max={2} step={0.1} show={fmtSI(p.L, 'm')} onChange={(L) => set({ L })} />
          <Slider label="Release angle" value={p.angle} min={5} max={170} step={5} show={`${p.angle}°`} onChange={(angle) => set({ angle })} />
          <PlayButtons clock={clock} />
          <Readings
            rows={[
              ['Time', fmtSI(t, 's'), 'osc-clock'],
              ['Angle', `${(Math.abs(q.theta) < 1e-3 ? 0 : (q.theta * 180) / Math.PI).toFixed(1)}°`],
              ['Period, exact', fmtSI(T, 's'), 'osc-period'],
              ['Period, small-angle', fmtSI(T0, 's'), 'osc-period0'],
              ['Difference', `${(100 * (T / T0 - 1)).toFixed(1)}%`, 'osc-diff'],
            ]}
          />
        </>
      }
      note={
        kind === 'simple'
          ? 'A 1 kg bob on a light rigid rod (a string would go slack above 90°), released from rest, no friction. The drawing is not to scale. The small-angle formula T = 2π√(L/g) assumes sin θ ≈ θ; the exact period grows with the amplitude. The graphs show two exact periods and repeat.'
          : 'A uniform 1 kg rod swinging about one end (drawing not to scale): I = mL²/3, with its center of mass L/2 below the pivot, so T = 2π√(2L/3g) for small angles. Released from rest, no friction. The graphs show two exact periods and repeat.'
      }
    />
  );
}

export default function Oscillator() {
  const [mode, setMode] = useState<Mode>('spring');
  return (
    <div className="space-y-3">
      <Choices
        label="Oscillator"
        value={mode}
        onChange={setMode}
        options={[
          ['spring', 'Spring'],
          ['simple', 'Pendulum'],
          ['rod', 'Rod pendulum'],
        ]}
      />
      {mode === 'spring' ? <SpringView /> : <PendulumView key={mode} kind={mode} />}
    </div>
  );
}
