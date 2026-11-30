import { useMemo, useState } from 'react';
import { fmtSI } from '../../sim/units';
import { Arrow, DragPoint, Drawing, Readings, SimLayout, Slider } from '../shared';
import { ChargeControls, ChargePoints } from './charges';
import type { Vec } from '../view';
import { enclosedCharge, fieldAt, gaussFlux, patchFlux, surfaceGap } from './model';
import { VIEW } from './setups';
import { useCharges } from './useCharges';

const FLUX_UNIT = 'N·m²/C';
/** Closer than this (as a fraction of the radius) and the patch sum is not accurate. */
const MIN_GAP = 0.1;

export default function GaussSurface() {
  const set = useCharges('dipole');
  const [center, setCenter] = useState<Vec>({ x: -0.2, y: 0 });
  const [r, setR] = useState(0.25);
  const s = { ...center, r };
  const close = surfaceGap(set.charges, s) < MIN_GAP;
  const summed = useMemo(
    () => (close ? null : patchFlux(set.charges, { x: center.x, y: center.y, r })),
    [set.charges, center, r, close],
  );
  const c = VIEW.px(center);

  const arrows = useMemo(() => {
    const n = 32;
    const all = Array.from({ length: n }, (_, k) => {
      const a = (2 * Math.PI * k) / n;
      const p = { x: center.x + r * Math.cos(a), y: center.y + r * Math.sin(a) };
      const e = fieldAt(set.charges, p);
      return { p, e, out: e.x * Math.cos(a) + e.y * Math.sin(a), mag: Math.hypot(e.x, e.y) };
    }).filter((x) => Number.isFinite(x.mag) && x.mag > 0);
    const top = Math.max(...all.map((x) => x.mag));
    // Square root scaling, so weak fields stay visible next to strong ones.
    return all.map((x) => ({ ...x, len: 40 * Math.sqrt(x.mag / top) }));
  }, [set.charges, center, r]);

  return (
    <SimLayout
      drawing={
        <Drawing label="Gaussian surface" h={VIEW.h}>
          <circle cx={c.x} cy={c.y} r={r * VIEW.s} fill="#f59e0b" fillOpacity={0.12} stroke="#d97706" strokeWidth={2} strokeDasharray="6 4" />
          {arrows.map((x, k) => (
            <Arrow key={k} from={VIEW.px(x.p)} dx={(x.e.x / x.mag) * x.len} dy={(-x.e.y / x.mag) * x.len} color={x.out > 0 ? '#dc2626' : '#2563eb'} />
          ))}
          {/* Wider than a charge and drawn under it, so both can always be grabbed. */}
          <DragPoint view={VIEW} at={center} onMove={setCenter} r={26} fill="#fbbf24" label="Center of the surface" />
          <ChargePoints set={set} view={VIEW} />
        </Drawing>
      }
      side={
        <>
          <ChargeControls set={set} />
          <Slider label="Sphere radius" value={r} min={0.08} max={0.45} step={0.01} show={fmtSI(r, 'm')} onChange={setR} />
          <Readings
            rows={[
              ['Charge inside', fmtSI(enclosedCharge(set.charges, s), 'C'), 'enclosed'],
              ['q / ε₀', fmtSI(gaussFlux(set.charges, s), FLUX_UNIT), 'gauss-flux'],
              ['Flux, added up', summed === null ? '—' : fmtSI(Math.abs(summed) < 0.05 ? 0 : summed, FLUX_UNIT), 'patch-flux'],
            ]}
          />
          {close && <p className="text-xs text-amber-700">A charge is too close to the surface to add up its flux accurately.</p>}
        </>
      }
      note="The dashed circle is a sphere cut through its middle. Red arrows point out of it and blue arrows point in; stronger fields get longer arrows, but not in proportion. The last reading adds E·dA over 28,800 patches of the whole sphere, without using Gauss's law, so you can see the two agree."
    />
  );
}
