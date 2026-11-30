// Preset circuits. Ported from starter/src/sim/presets.js. No React here.

import type { CircuitElement, ElementType, Point, SolveMode } from './types';
import type { Quantity } from './simulation';
import { rcCharge, rlcStepVc, rlRise } from './analytic';

let counter = 0;
export const newId = (): string => `e${Date.now().toString(36)}${(counter++).toString(36)}`;

const el = (
  type: ElementType,
  a: Point,
  b: Point,
  value = 0,
  extra: Partial<CircuitElement> = {},
): CircuitElement => ({ id: newId(), type, a, b, value, ...extra });
const gnd = (p: Point): CircuitElement => ({ id: newId(), type: 'GND', a: p, b: p, value: 0 });

export interface Preset {
  name: string;
  mode: SolveMode;
  dt: number;
  /** Solver substeps per displayed step while unedited. Defaults to SUBSTEPS. */
  substeps?: number;
  note: string;
  build: () => CircuitElement[];
  /**
   * Analytic curve for one part, valid while the preset is unedited and run from t = 0.
   * `part` is the index into build()'s array.
   */
  theory?: { part: number; quantity: Quantity; label: string; f: (t: number) => number };
}

export const PRESETS: Preset[] = [
  {
    name: 'Voltage divider',
    mode: 'dc',
    dt: 1e-3,
    note: 'Two resistors in series split the source voltage in proportion to their resistance. Try changing R2 and predict the midpoint voltage before you look.',
    build: () => [
      el('V', [4, 6], [4, 14], 9),
      el('W', [4, 6], [10, 6]),
      el('R', [10, 6], [10, 10], 1000),
      el('R', [10, 10], [10, 14], 2000),
      el('W', [10, 14], [4, 14]),
      gnd([4, 14]),
    ],
  },
  {
    name: 'Series and parallel',
    mode: 'dc',
    dt: 1e-3,
    note: 'R2 and R3 are in parallel, and that pair is in series with R1. Find the equivalent resistance by hand, then check the source current.',
    build: () => [
      el('V', [4, 6], [4, 14], 12),
      el('W', [4, 6], [8, 6]),
      el('R', [8, 6], [14, 6], 1000),
      el('R', [14, 6], [14, 14], 2000),
      el('W', [14, 6], [20, 6]),
      el('R', [20, 6], [20, 14], 2000),
      el('W', [20, 14], [14, 14]),
      el('W', [14, 14], [4, 14]),
      gnd([4, 14]),
    ],
  },
  {
    name: 'Two loop (Kirchhoff)',
    mode: 'dc',
    dt: 1e-3,
    note: 'A classic Kirchhoff problem. Write the junction rule at the top middle node and the loop rule for each loop, solve, then compare.',
    build: () => [
      el('V', [4, 6], [4, 14], 12),
      el('W', [4, 6], [6, 6]),
      el('R', [6, 6], [12, 6], 2),
      el('R', [12, 6], [12, 14], 3),
      el('R', [12, 6], [18, 6], 4),
      el('W', [18, 6], [20, 6]),
      el('V', [20, 6], [20, 14], 6),
      el('W', [4, 14], [12, 14]),
      el('W', [12, 14], [20, 14]),
      gnd([4, 14]),
    ],
  },
  {
    name: 'RC charging',
    mode: 'tran',
    dt: 1e-3,
    note: 'τ = RC = 0.1 s. After one time constant the capacitor reaches about 63% of the source voltage. Open the switch while it charges and watch it hold its charge.',
    build: () => [
      el('V', [4, 6], [4, 14], 5),
      el('SW', [4, 6], [9, 6], 0, { closed: true }),
      el('R', [9, 6], [16, 6], 1000),
      el('C', [16, 6], [16, 14], 100e-6),
      el('W', [16, 14], [4, 14]),
      gnd([4, 14]),
    ],
    theory: { part: 3, quantity: 'V', label: '5(1 − e^(−t/0.1 s))', f: (t) => rcCharge(t, 5, 1000, 100e-6) },
  },
  {
    name: 'RC discharge',
    mode: 'tran',
    dt: 1e-3,
    note: 'Let the capacitor charge, then flip S1 open and S2 closed. The capacitor discharges through R2 with τ = R2·C.',
    build: () => [
      el('V', [4, 6], [4, 14], 5),
      el('SW', [4, 6], [8, 6], 0, { closed: true }),
      el('R', [8, 6], [14, 6], 1000),
      el('C', [14, 6], [14, 14], 100e-6),
      el('W', [14, 6], [18, 6]),
      el('SW', [18, 6], [22, 6], 0, { closed: false }),
      el('R', [22, 6], [22, 14], 2000),
      el('W', [22, 14], [14, 14]),
      el('W', [14, 14], [4, 14]),
      gnd([4, 14]),
    ],
    theory: { part: 3, quantity: 'V', label: 'Charging 5(1 − e^(−t/0.1 s))', f: (t) => rcCharge(t, 5, 1000, 100e-6) },
  },
  {
    name: 'RL circuit',
    mode: 'tran',
    dt: 2e-5,
    note: 'τ = L/R = 1 ms. The inductor resists changes in current, so current rises exponentially toward V/R.',
    build: () => [
      el('V', [4, 6], [4, 14], 5),
      el('SW', [4, 6], [9, 6], 0, { closed: true }),
      el('R', [9, 6], [16, 6], 100),
      el('L', [16, 6], [16, 14], 0.1),
      el('W', [16, 14], [4, 14]),
      gnd([4, 14]),
    ],
    theory: { part: 3, quantity: 'I', label: '0.05(1 − e^(−t/1 ms))', f: (t) => rlRise(t, 5, 100, 0.1) },
  },
  {
    name: 'RLC oscillation',
    mode: 'tran',
    dt: 2e-5,
    note: 'Underdamped series RLC. ω₀ = 1/√(LC) = 1000 rad/s, and damping α = R/2L = 500 /s, so it rings at ω_d = √(ω₀² − α²) ≈ 866 rad/s (period about 7.3 ms) while it settles. Raise R to 20 Ω for critical damping and higher for overdamping.',
    build: () => [
      el('V', [4, 6], [4, 14], 5),
      el('SW', [4, 6], [8, 6], 0, { closed: true }),
      el('R', [8, 6], [13, 6], 10),
      el('L', [13, 6], [19, 6], 0.01),
      el('C', [19, 6], [19, 14], 100e-6),
      el('W', [19, 14], [4, 14]),
      gnd([4, 14]),
    ],
    theory: { part: 4, quantity: 'V', label: 'Underdamped step response', f: (t) => rlcStepVc(t, 5, 10, 0.01, 100e-6) },
  },
  {
    name: 'Capacitors in series',
    mode: 'dc',
    dt: 5e-6,
    note: 'Capacitors in series carry the same charge, so the smaller one takes the larger voltage. Find C_eq and Q by hand, predict both voltages, then check. Switch to Time to watch them charge with τ = R·C_eq.',
    build: () => [
      el('V', [4, 6], [4, 14], 12),
      el('R', [4, 6], [10, 6], 1000),
      el('C', [10, 6], [10, 10], 1e-6),
      el('C', [10, 10], [10, 14], 3e-6),
      el('W', [10, 14], [4, 14]),
      gnd([4, 14]),
    ],
  },
  {
    name: 'Capacitors in parallel',
    mode: 'dc',
    dt: 2e-5,
    note: 'Capacitors in parallel share the same voltage, so the larger one holds more charge. Predict the charge on each, Q = CV. Switch to Time to watch them charge together with τ = R(C1 + C2).',
    build: () => [
      el('V', [4, 6], [4, 14], 12),
      el('R', [4, 6], [10, 6], 1000),
      el('C', [10, 6], [10, 14], 1e-6),
      el('W', [10, 6], [16, 6]),
      el('C', [16, 6], [16, 14], 3e-6),
      el('W', [16, 14], [10, 14]),
      el('W', [10, 14], [4, 14]),
      gnd([4, 14]),
    ],
  },
  {
    name: 'LC oscillation',
    mode: 'tran',
    dt: 1e-5,
    // Nothing damps this circuit, so it needs small solver steps to keep its swing (timestep.ts).
    substeps: 63,
    note: 'No resistance, so the swing never dies out. The inductor keeps the current going, so the capacitor charges past the battery voltage and then drives the current back. ω = 1/√(LC) = 1000 rad/s, so the period is 2π/ω ≈ 6.28 ms, and the capacitor swings between 0 and twice the battery voltage.',
    build: () => [
      el('V', [4, 6], [4, 14], 5),
      el('SW', [4, 6], [9, 6], 0, { closed: true }),
      el('L', [9, 6], [16, 6], 0.01),
      el('C', [16, 6], [16, 14], 100e-6),
      el('W', [16, 14], [4, 14]),
      gnd([4, 14]),
    ],
    theory: { part: 3, quantity: 'V', label: '5(1 − cos 1000t)', f: (t) => rlcStepVc(t, 5, 0, 0.01, 100e-6) },
  },
  {
    name: 'Blank board',
    mode: 'dc',
    dt: 1e-3,
    note: 'Build your own circuit. Pick a part from the toolbar, click a start point, then click an end point.',
    build: () => [],
  },
];
