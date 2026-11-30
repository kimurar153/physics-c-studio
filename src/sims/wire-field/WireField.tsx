import { useState } from 'react';
import { fmtSI } from '../../sim/units';
import { Arrow, Choices, DragPoint, Drawing, Readings, SimLayout, Slider } from '../shared';
import { makeView, W, type Vec } from '../view';
import { fieldOfWires, forcePerLength, idealSolenoid, solenoidAxis, type Wire } from './model';

const VIEW = makeView({ x0: -0.16, y0: -0.1, x1: 0.16, y1: 0.1 });
const amps = (I: number) => (I === 0 ? '0 A' : `${fmtSI(Math.abs(I), 'A')} ${I > 0 ? 'out' : 'in'}`);

function Wires({ two }: { two: boolean }) {
  const [I1, setI1] = useState(10);
  const [I2, setI2] = useState(-10);
  const [d, setD] = useState(0.1);
  const [probe, setProbe] = useState<Vec>({ x: 0, y: 0.05 });
  const wires: Wire[] = two ? [{ x: -d / 2, y: 0, I: I1 }, { x: d / 2, y: 0, I: I2 }] : [{ x: 0, y: 0, I: I1 }];
  const b = fieldOfWires(wires, probe.x, probe.y);
  const mag = Math.hypot(b.x, b.y);
  const force = forcePerLength(I1, I2, d);

  const grid = Array.from({ length: 15 * 9 }, (_, k) => ({
    x: VIEW.b.x0 + ((k % 15) + 0.5) * ((VIEW.b.x1 - VIEW.b.x0) / 15),
    y: VIEW.b.y0 + (Math.floor(k / 15) + 0.5) * ((VIEW.b.y1 - VIEW.b.y0) / 9),
  })).map((p) => {
    const f = fieldOfWires(wires, p.x, p.y);
    return { p, f, m: Math.hypot(f.x, f.y) };
  });

  return (
    <SimLayout
      drawing={
        <Drawing label="Magnetic field of wires" h={VIEW.h}>
          {grid.map(({ p, f, m }, k) => {
            if (!Number.isFinite(m) || m === 0) return null;
            const c = VIEW.px(p);
            // Length on a log scale from 1 uT to 1 mT: the field varies too much to draw to scale.
            const len = 8 + 16 * Math.min(1, Math.max(0, Math.log10(m / 1e-6) / 3));
            return <Arrow key={k} from={{ x: c.x - ((f.x / m) * len) / 2, y: c.y + ((f.y / m) * len) / 2 }} dx={(f.x / m) * len} dy={(-f.y / m) * len} color="#94a3b8" width={1.3} />;
          })}
          {wires.map((w, k) => {
            const c = VIEW.px(w);
            return (
              <g key={k} stroke="#0f172a" fill="white" strokeWidth={2}>
                <circle cx={c.x} cy={c.y} r={11} />
                {w.I > 0 && <circle cx={c.x} cy={c.y} r={2.5} fill="#0f172a" />}
                {w.I < 0 && <path d={`M${c.x - 6} ${c.y - 6}l12 12m0 -12l-12 12`} />}
              </g>
            );
          })}
          {Number.isFinite(mag) && mag > 0 && <Arrow from={VIEW.px(probe)} dx={(b.x / mag) * 45} dy={(-b.y / mag) * 45} color="#059669" width={3} />}
          <DragPoint view={VIEW} at={probe} onMove={setProbe} r={7} fill="#059669" label="Probe" />
        </Drawing>
      }
      side={
        <>
          <Slider label={two ? 'Left current' : 'Current'} value={I1} min={-20} max={20} step={1} show={amps(I1)} onChange={setI1} />
          {two && (
            <>
              <Slider label="Right current" value={I2} min={-20} max={20} step={1} show={amps(I2)} onChange={setI2} />
              <Slider label="Distance apart" value={d * 100} min={4} max={24} step={1} show={`${Math.round(d * 100)} cm`} onChange={(v) => setD(v / 100)} />
            </>
          )}
          <Readings
            rows={[
              ['B at the probe', Number.isFinite(mag) ? fmtSI(mag, 'T') : '—', 'wire-b'],
              ...(two
                ? ([['Force per meter', force === 0 ? '0 N/m' : `${fmtSI(Math.abs(force), 'N/m')}, ${force > 0 ? 'attract' : 'repel'}`, 'wire-f']] as [string, string, string][])
                : ([['Distance', fmtSI(Math.hypot(probe.x, probe.y), 'm')]] as [string, string][])),
            ]}
          />
        </>
      }
      note="Long straight wires seen end on: a dot is current out of the page, a cross is into it. The gray arrows have lengths on a log scale, and the green one shows direction only. The readings are exact."
    />
  );
}

function Solenoid() {
  const [turns, setTurns] = useState(500);
  const [length, setLength] = useState(0.25);
  const [radius, setRadius] = useState(0.02);
  const [I, setI] = useState(2);
  const H = 300;
  const ideal = idealSolenoid(turns, length, I);
  const half = 0.3; // plot from -30 cm to 30 cm
  const X = (x: number) => W / 2 + (x / half) * (W / 2 - 30);
  const Y = (b: number) => H - 40 - (b / (ideal * 1.15 || 1)) * (H - 130);
  const pts = Array.from({ length: 161 }, (_, k) => -half + (2 * half * k) / 160).map((x) => `${X(x).toFixed(1)},${Y(solenoidAxis(turns, length, radius, I, x)).toFixed(1)}`);
  const coils = 24;

  return (
    <SimLayout
      drawing={
        <Drawing label="Field along the axis of a solenoid" h={H}>
          {Array.from({ length: coils }, (_, k) => (
            <ellipse key={k} cx={X(-length / 2 + (length * (k + 0.5)) / coils)} cy={40} rx={4} ry={6 + radius * 400} fill="none" stroke="#b45309" strokeWidth={1.5} />
          ))}
          <line x1={20} x2={W - 20} y1={Y(0)} y2={Y(0)} stroke="#334155" />
          <line x1={X(-length / 2)} x2={X(length / 2)} y1={Y(ideal)} y2={Y(ideal)} stroke="#f97316" strokeWidth={2} strokeDasharray="7 5" />
          <polyline points={pts.join(' ')} fill="none" stroke="#2563eb" strokeWidth={2.5} />
          {[-length / 2, length / 2].map((x) => (
            <line key={x} x1={X(x)} x2={X(x)} y1={70} y2={Y(0)} stroke="#cbd5e1" strokeDasharray="3 4" />
          ))}
          <text x={W / 2} y={H - 14} textAnchor="middle" fontSize={12} fill="#475569">
            position along the axis, −30 cm to 30 cm
          </text>
        </Drawing>
      }
      side={
        <>
          <Slider label="Turns" value={turns} min={50} max={1000} step={50} show={String(turns)} onChange={setTurns} />
          <Slider label="Length" value={length * 100} min={2} max={50} step={1} show={`${Math.round(length * 100)} cm`} onChange={(v) => setLength(v / 100)} />
          <Slider label="Radius" value={radius * 100} min={0.5} max={8} step={0.5} show={`${(radius * 100).toFixed(1)} cm`} onChange={(v) => setRadius(v / 100)} />
          <Slider label="Current" value={I} min={0} max={5} step={0.5} show={fmtSI(I, 'A')} onChange={setI} />
          <Readings
            rows={[
              ['Ideal μ₀nI', fmtSI(ideal, 'T'), 'sol-ideal'],
              ['At the center', fmtSI(solenoidAxis(turns, length, radius, I, 0), 'T'), 'sol-center'],
              ['At an end', fmtSI(solenoidAxis(turns, length, radius, I, length / 2), 'T')],
            ]}
          />
        </>
      }
      note="Blue is the field on the axis, adding up turns packed evenly along the length. Dashed orange is the ideal long solenoid, μ₀nI inside. Make it long and thin and the two agree at the center; at an end the field is about half. Ampère's law gives the ideal value only when the length is much more than the radius."
    />
  );
}

export default function WireField() {
  const [mode, setMode] = useState<'one' | 'two' | 'solenoid'>('one');
  return (
    <div className="space-y-3">
      <Choices
        label="Source"
        value={mode}
        onChange={setMode}
        options={[
          ['one', 'One wire'],
          ['two', 'Two wires'],
          ['solenoid', 'Solenoid'],
        ]}
      />
      {mode === 'solenoid' ? <Solenoid /> : <Wires key={mode} two={mode === 'two'} />}
    </div>
  );
}
