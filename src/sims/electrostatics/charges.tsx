import { fmtSI } from '../../sim/units';
import { Choices, DragPoint, Slider } from '../shared';
import type { View } from '../view';
import { MAX_CHARGES, NC } from './setups';
import type { ChargeSet } from './useCharges';

const sign = (q: number) => (q > 0 ? '+' : q < 0 ? '−' : '0');

export function ChargePoints({ set, view }: { set: ChargeSet; view: View }) {
  return set.charges.map((c, k) => (
    <DragPoint
      key={k}
      view={view}
      at={c}
      onMove={(p) => set.move(k, p)}
      onSelect={() => set.select(k)}
      selected={k === set.selected}
      label={`Charge ${k + 1}, ${fmtSI(c.q, 'C')}`}
      fill={c.q > 0 ? '#dc2626' : c.q < 0 ? '#2563eb' : '#64748b'}
      text={sign(c.q)}
    />
  ));
}

export function ChargeControls({ set }: { set: ChargeSet }) {
  const c = set.charges[set.selected] ?? set.charges[0];
  const btn = 'rounded border border-slate-300 bg-white px-2.5 py-1 text-sm hover:bg-slate-100 disabled:opacity-40';
  return (
    <div className="space-y-2">
      <Choices
        label="Charge setups"
        value={set.setup}
        onChange={set.load}
        options={[
          ['single', 'One'],
          ['dipole', 'Dipole'],
          ['like', 'Like pair'],
          ['line', 'Line'],
        ]}
      />
      <Slider
        label={`Charge ${set.selected + 1}`}
        value={c.q / NC}
        min={-3}
        max={3}
        step={0.5}
        show={fmtSI(c.q, 'C')}
        onChange={(v) => set.setQ(v * NC)}
      />
      <div className="flex gap-2">
        <button type="button" className={btn} onClick={set.add} disabled={set.charges.length >= MAX_CHARGES}>
          Add charge
        </button>
        <button type="button" className={btn} onClick={set.remove} disabled={set.charges.length <= 1}>
          Remove
        </button>
      </div>
    </div>
  );
}
