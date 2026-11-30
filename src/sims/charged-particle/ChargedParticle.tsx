import { useState } from 'react';
import { niceFloor } from '../../sim/timestep';
import { fmtSI } from '../../sim/units';
import { E_CHARGE, M_ALPHA, M_ELECTRON, M_PROTON } from '../constants';
import { Arrow, Choices, Drawing, PlayButtons, Readings, SimLayout, Slider } from '../shared';
import { useClock } from '../useClock';
import { makeView, W } from '../view';
import { magneticForce, motion, orbitPeriod, orbitRadius } from './model';

const KINDS = {
  proton: { name: 'Proton', q: E_CHARGE, m: M_PROTON },
  electron: { name: 'Electron', q: -E_CHARGE, m: M_ELECTRON },
  alpha: { name: 'Alpha', q: 2 * E_CHARGE, m: M_ALPHA },
} as const;
type Kind = keyof typeof KINDS;

export default function ChargedParticle() {
  const [kind, setKind] = useState<Kind>('proton');
  const [v, setV] = useState(5e5);
  const [mT, setMT] = useState(50);
  const { q, m } = KINDS[kind];
  const p = { q, m, v, B: mT * 1e-3 };

  // Each particle has its own fixed scale (its m/q next to a proton's), so changing v or B
  // visibly changes the circle, and so does a scale bar that names the size.
  const ratio = m / Math.abs(q) / (M_PROTON / E_CHARGE);
  const half = 0.45 * ratio;
  const view = makeView({ x0: -1.6 * half, y0: -half, x1: 1.6 * half, y1: half });
  const still = p.B === 0;
  const T = orbitPeriod(p);
  // A 50 mT orbit takes about 3 real seconds. The path repeats, so one turn is all there is to draw.
  const rate = orbitPeriod({ ...p, B: 0.05 }) / 3;
  const tOut = (2 * half) / v;
  // With no field it leaves the view, and the run ends there.
  const clock = useClock(rate, still ? tOut : Infinity);
  const { t } = clock;
  const now = motion(p, t);
  const span = still ? t : Math.min(t, T);
  const path = Array.from({ length: 121 }, (_, k) => view.px(motion(p, (span * k) / 120)));
  const at = view.px(now);
  const force = { x: q * now.vy * p.B, y: -q * now.vx * p.B };
  const f = Math.hypot(force.x, force.y) || 1;
  const bar = niceFloor(150 / view.s);

  const change = (fn: () => void) => {
    fn();
    clock.rewind();
  };

  return (
    <SimLayout
      drawing={
        <Drawing label="Charged particle in a magnetic field" h={view.h}>
          {Array.from({ length: 11 * 6 }, (_, k) => {
            const x = ((k % 11) + 0.5) * (W / 11);
            const y = (Math.floor(k / 11) + 0.5) * (view.h / 6);
            if (p.B === 0) return null;
            return p.B > 0 ? (
              <g key={k} stroke="#94a3b8" fill="none">
                <circle cx={x} cy={y} r={5} />
                <circle cx={x} cy={y} r={1.2} fill="#94a3b8" />
              </g>
            ) : (
              <path key={k} d={`M${x - 4} ${y - 4}l8 8m0 -8l-8 8`} stroke="#94a3b8" />
            );
          })}
          <polyline points={path.map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(' ')} fill="none" stroke="#f59e0b" strokeWidth={2} />
          <Arrow from={at} dx={(now.vx / v) * 55} dy={(-now.vy / v) * 55} color="#2563eb" width={3} />
          {!still && <Arrow from={at} dx={(force.x / f) * 45} dy={(-force.y / f) * 45} color="#dc2626" width={3} />}
          <circle cx={at.x} cy={at.y} r={8} fill={q > 0 ? '#dc2626' : '#2563eb'} stroke="white" />
          <line x1={16} x2={16 + bar * view.s} y1={view.h - 14} y2={view.h - 14} stroke="#0f172a" strokeWidth={2} />
          <text x={16} y={view.h - 20} fontSize={12} fill="#0f172a">
            {fmtSI(bar, 'm')}
          </text>
        </Drawing>
      }
      side={
        <>
          <Choices
            label="Particle"
            value={kind}
            options={(Object.keys(KINDS) as Kind[]).map((k) => [k, KINDS[k].name] as const)}
            onChange={(k) => change(() => setKind(k))}
          />
          <Slider label="Speed" value={v / 1e5} min={2} max={10} step={0.5} show={fmtSI(v, 'm/s')} onChange={(x) => change(() => setV(x * 1e5))} />
          <Slider
            label="Field"
            value={mT}
            min={-100}
            max={100}
            step={10}
            show={mT === 0 ? '0 T' : `${Math.abs(mT)} mT ${mT > 0 ? 'out of' : 'into'} page`}
            onChange={(x) => change(() => setMT(x))}
          />
          <PlayButtons clock={clock} />
          <Readings
            rows={[
              ['Radius', still ? 'straight line' : fmtSI(orbitRadius(p), 'm'), 'orbit-r'],
              ['Period', still ? '—' : fmtSI(T, 's'), 'orbit-t'],
              ['Force', still ? '0 N' : `${magneticForce(p).toExponential(2)} N`],
              ['Time', fmtSI(t, 's'), 'particle-clock'],
            ]}
          />
        </>
      }
      note="Dots are a field out of the page and crosses a field into it. The blue arrow is the direction of the velocity and the red arrow of the force, always at right angles, so the speed never changes. Each particle has its own scale bar. Weak fields give circles larger than the view. Speeds are far below light, so no relativity is needed."
    />
  );
}
