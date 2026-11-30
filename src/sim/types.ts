// Shared types for the circuit simulator. No React here.

/** Grid point [x, y]. */
export type Point = [number, number];

/**
 * Element types:
 *   W   ideal wire              R   resistor (ohms)
 *   C   capacitor (farads)      L   inductor (henries)
 *   V   voltage source (a is +) I   current source (a -> b through it)
 *   SW  switch                  GND ground reference (uses only `a`)
 *   AM  ammeter (ideal, 0 ohm)  VM  voltmeter (ideal, open circuit)
 *   B   bulb (ohms)
 */
export type ElementType = 'W' | 'R' | 'C' | 'L' | 'V' | 'I' | 'SW' | 'GND' | 'AM' | 'VM' | 'B';

export interface CircuitElement {
  id: string;
  type: ElementType;
  a: Point;
  b: Point;
  /** Ohms, farads, henries, volts, or amps depending on type. 0 for parts without a value. */
  value: number;
  /** Switches only: true conducts like a wire. */
  closed?: boolean;
  /** Bulbs only: power in watts at which the bulb glows at full brightness. */
  rated?: number;
}

export interface TransientState {
  /** Capacitor voltage at the previous step, by element id. */
  vC: Record<string, number>;
  /** Inductor current at the previous step, by element id. */
  iL: Record<string, number>;
}

export type SolveMode = 'dc' | 'tran';

export interface SolveOptions {
  mode?: SolveMode;
  dt?: number;
  state?: TransientState;
}

/**
 * Sign convention for element results:
 *   v = Va - Vb
 *   i = current flowing from terminal a to terminal b THROUGH the element
 *   p = v * i  (positive means the element absorbs power)
 */
export interface SolveResult {
  ok: boolean;
  warnings: string[];
  /** Voltage at every grid point used by a part, keyed "x,y". */
  nodeV: Record<string, number>;
  elV: Record<string, number>;
  /** null for parts whose current is not defined by the solve (wires, switches). */
  elI: Record<string, number | null>;
  /** null where elI is null. */
  elP: Record<string, number | null>;
  newState: TransientState;
}
