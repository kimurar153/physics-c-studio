import { useMemo, useState } from 'react';
import { fmtSI } from '../../sim/units';
import { Arrow, DragPoint, Drawing, Readings, SimLayout } from '../shared';
import { ChargeControls, ChargePoints } from './charges';
import type { Vec } from '../view';
import { contour, fieldAt, moveWork, potentialAt } from './model';
import { VIEW } from './setups';
import { useCharges } from './useCharges';

const LEVELS = [-160, -80, -40, -20, 0, 20, 40, 80, 160];
const color = (v: number) => (v > 0 ? '#dc2626' : v < 0 ? '#2563eb' : '#64748b');

export default function Equipotential() {
  const set = useCharges('dipole');
  const [a, setA] = useState<Vec>({ x: -0.35, y: 0.2 });
  const [b, setB] = useState<Vec>({ x: 0.3, y: 0.25 });
  const curves = useMemo(
    () => LEVELS.map((v) => ({ v, segs: contour((p) => potentialAt(set.charges, p), v, VIEW.b, 96) })),
    [set.charges],
  );
  const [va, vb] = [potentialAt(set.charges, a), potentialAt(set.charges, b)];
  const e = fieldAt(set.charges, a);
  const mag = Math.hypot(e.x, e.y);
  const ok = Number.isFinite(va) && Number.isFinite(vb);

  return (
    <SimLayout
      drawing={
        <Drawing label="Equipotential map" h={VIEW.h}>
          {curves.map(({ v, segs }) => (
            <path
              key={v}
              data-level={v}
              d={segs.map(([p, q]) => [VIEW.px(p), VIEW.px(q)]).map(([p, q]) => `M${p.x.toFixed(1)} ${p.y.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('')}
              fill="none"
              stroke={color(v)}
              strokeWidth={v === 0 ? 2 : 1.4}
              strokeOpacity={v === 0 ? 1 : 0.35 + 0.15 * Math.log2(Math.abs(v) / 20)}
            />
          ))}
          <ChargePoints set={set} view={VIEW} />
          {Number.isFinite(mag) && mag > 0 && <Arrow from={VIEW.px(a)} dx={(e.x / mag) * 45} dy={(-e.y / mag) * 45} color="#059669" width={3} />}
          <DragPoint view={VIEW} at={a} onMove={setA} r={9} fill="#059669" text="A" label="Probe A" />
          <DragPoint view={VIEW} at={b} onMove={setB} r={9} fill="#7c3aed" text="B" label="Probe B" />
        </Drawing>
      }
      side={
        <>
          <ChargeControls set={set} />
          <Readings
            rows={[
              ['V at A', ok ? fmtSI(va, 'V') : '—', 'va'],
              ['V at B', ok ? fmtSI(vb, 'V') : '—', 'vb'],
              ['Work, +1 nC from A to B', ok ? fmtSI(moveWork(set.charges, 1e-9, a, b), 'J') : '—', 'move-work'],
              ['E at A', Number.isFinite(mag) ? fmtSI(mag, 'N/C') : '—'],
            ]}
          />
        </>
      }
      note={`Curves are drawn at ${LEVELS.filter((v) => v >= 0).join(', ')} V and the same negative values (red positive, blue negative, gray 0 V), with V = 0 at infinity. The green arrow is the direction of E at A: always perpendicular to the curve through it, pointing toward lower V. The work is what you do, moving the charge slowly.`}
    />
  );
}
