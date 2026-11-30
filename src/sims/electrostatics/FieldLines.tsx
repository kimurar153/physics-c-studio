import { useMemo, useState } from 'react';
import { fmtSI } from '../../sim/units';
import { Arrow, DragPoint, Drawing, Readings, SimLayout } from '../shared';
import { ChargeControls, ChargePoints } from './charges';
import { fieldAt, fieldLines, potentialAt } from './model';
import { NC, VIEW } from './setups';
import { W, type Vec } from '../view';
import { useCharges } from './useCharges';

export default function FieldLines() {
  const set = useCharges('dipole');
  const [probe, setProbe] = useState<Vec>({ x: 0, y: 0.25 });
  // Lines run past the edge of the view, so ones that leave and come back are still drawn.
  const lines = useMemo(() => fieldLines(set.charges, { x0: -2, y0: -2, x1: 2, y1: 2 }, 0.008, 10, NC), [set.charges]);
  const e = fieldAt(set.charges, probe);
  const mag = Math.hypot(e.x, e.y);
  const p = VIEW.px(probe);

  return (
    <SimLayout
      drawing={
        <Drawing label="Electric field lines" h={VIEW.h}>
          {lines.map((line, k) => {
            const pts = line.map(VIEW.px);
            // Put the arrow halfway along the part of the line that is on screen.
            const seen = pts.flatMap((q, i) => (q.x > 0 && q.x < W && q.y > 0 && q.y < VIEW.h ? [i] : []));
            const i = seen[Math.floor(seen.length / 2)] ?? 0;
            const [a, b] = [pts[i], pts[Math.min(i + 2, pts.length - 1)]];
            return (
              <g key={k} data-testid="field-line">
                <polyline points={pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')} fill="none" stroke="#94a3b8" strokeWidth={1.2} />
                {a && b && (
                  <Arrow from={a} dx={((b.x - a.x) / (Math.hypot(b.x - a.x, b.y - a.y) || 1)) * 12} dy={((b.y - a.y) / (Math.hypot(b.x - a.x, b.y - a.y) || 1)) * 12} color="#64748b" width={1.2} />
                )}
              </g>
            );
          })}
          <ChargePoints set={set} view={VIEW} />
          {Number.isFinite(mag) && mag > 0 && <Arrow from={p} dx={(e.x / mag) * 45} dy={(-e.y / mag) * 45} color="#059669" width={3} />}
          <DragPoint view={VIEW} at={probe} onMove={setProbe} r={7} fill="#059669" label="Probe" />
        </Drawing>
      }
      side={
        <>
          <ChargeControls set={set} />
          <Readings
            rows={[
              ['Field at the probe', Number.isFinite(mag) ? fmtSI(mag, 'N/C') : '—', 'probe-e'],
              ['Potential there', Number.isFinite(mag) ? fmtSI(potentialAt(set.charges, probe), 'V') : '—'],
            ]}
          />
        </>
      }
      note="Drag the charges and the green probe, whose arrow shows direction only. Lines leave the positive charges in proportion to their size (or reach the negative ones, if the total is negative). This is a flat slice through a 3D field, so the number reaching the other charges and the spacing of the lines are only rough guides, and a line can stop at a point of zero field. The readings are exact."
    />
  );
}
