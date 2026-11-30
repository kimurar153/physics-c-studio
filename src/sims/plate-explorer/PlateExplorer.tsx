import { useState } from 'react';
import { fmtSI } from '../../sim/units';
import { Arrow, Choices, Drawing, Readings, SimLayout, Slider } from '../shared';
import { fmtSmall, W } from '../view';
import { plateState, setConnected, type Plates } from './model';

const H = 300;

export default function PlateExplorer() {
  const [p, setP] = useState<Plates>({ area: 0.02, gap: 1e-3, kappa: 1, connected: true, battery: 12, heldCharge: 0 });
  const s = plateState(p);
  const set = (patch: Partial<Plates>) => setP({ ...p, ...patch });

  // Drawing only: plate width follows the side of a square plate, and the gap is exaggerated.
  const width = 120 + 380 * Math.sqrt(p.area / 0.05);
  const gap = 24 + 150 * (p.gap / 5e-3);
  const x0 = (W - width) / 2;
  const top = (H - gap) / 2;
  // Charge marks grow with the square root of Q, which spans a factor of 10,000. Arrow spacing is
  // proportional to 1/E, so equal fields look equally dense on plates of any width, until they are packed solid.
  const charges = Math.max(1, Math.min(Math.floor(width / 7), Math.round(9 * Math.sqrt(s.Q / 2.125e-9))));
  const arrows = Math.max(1, Math.min(Math.floor(width / 8), Math.round((width * s.E) / (12e3 * 30))));
  const spread = (n: number, k: number) => x0 + (width * (k + 0.5)) / n;

  return (
    <SimLayout
      drawing={
        <Drawing label="Parallel plate capacitor" h={H}>
          <rect x={x0} y={top} width={width} height={gap} fill="#f59e0b" fillOpacity={Math.min(0.5, (p.kappa - 1) * 0.1)} />
          <rect x={x0} y={top - 10} width={width} height={10} fill="#dc2626" />
          <rect x={x0} y={top + gap} width={width} height={10} fill="#2563eb" />
          {Array.from({ length: charges }, (_, k) => (
            <g key={k} fontSize={charges > 34 ? 9 : 14} fontWeight={700} textAnchor="middle">
              <text x={spread(charges, k)} y={top - 14} fill="#dc2626">
                +
              </text>
              <text x={spread(charges, k)} y={top + gap + 24} fill="#2563eb">
                −
              </text>
            </g>
          ))}
          {Array.from({ length: arrows }, (_, k) => (
            <Arrow key={k} from={{ x: spread(arrows, k), y: top + 2 }} dx={0} dy={gap - 4} color="#059669" width={1.5} />
          ))}
          <text x={12} y={22} fontSize={13} fill="#475569">
            {p.connected ? `Battery connected: V fixed at ${fmtSI(p.battery, 'V')}` : `Battery disconnected: Q fixed at ${fmtSI(s.Q, 'C')}`}
          </text>
        </Drawing>
      }
      side={
        <>
          <Choices
            label="Battery"
            value={p.connected ? 'on' : 'off'}
            options={[
              ['on', 'Connected'],
              ['off', 'Disconnected'],
            ]}
            onChange={(v) => setP(setConnected(p, v === 'on'))}
          />
          <Slider label="Battery voltage" value={p.battery} min={1} max={24} step={1} show={fmtSI(p.battery, 'V')} disabled={!p.connected} onChange={(battery) => set({ battery })} />
          <Slider label="Plate area" value={p.area * 1e4} min={50} max={500} step={10} show={`${Math.round(p.area * 1e4)} cm²`} onChange={(v) => set({ area: v / 1e4 })} />
          <Slider label="Gap" value={p.gap * 1e3} min={0.5} max={5} step={0.1} show={`${(p.gap * 1e3).toFixed(1)} mm`} onChange={(v) => set({ gap: v / 1e3 })} />
          <Slider label="Dielectric constant κ" value={p.kappa} min={1} max={6} step={0.1} show={p.kappa.toFixed(1)} onChange={(kappa) => set({ kappa })} />
          <Readings
            rows={[
              ['C', fmtSI(s.C, 'F'), 'plate-c'],
              ['Q', fmtSmall(s.Q, 'C'), 'plate-q'],
              ['V', fmtSI(s.V, 'V'), 'plate-v'],
              ['E', fmtSI(s.E, 'V/m')],
              ['Energy U', fmtSmall(s.U, 'J'), 'plate-u'],
              ['Energy density', fmtSI(s.u, 'J/m³')],
            ]}
          />
        </>
      }
      note="Ideal plates with a uniform field and no fringing, and a dielectric that fills the gap. The drawing exaggerates the gap. Closer arrows mean a stronger field, and more + and − marks mean more charge (not in proportion), until there is no room for more. The numbers are exact. Predict what each slider does to Q, V, and U with the battery connected, then disconnect it and predict again."
    />
  );
}
