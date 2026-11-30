// Ideal parallel plate capacitor (no fringing), with a dielectric that fills the gap. No React here.
// With the battery connected V is fixed and charge flows; disconnected, Q is fixed and V responds.

import { EPS0 } from '../constants';

export interface Plates {
  /** Plate area, m^2. */
  area: number;
  /** Gap, m. */
  gap: number;
  /** Dielectric constant, 1 for vacuum. */
  kappa: number;
  connected: boolean;
  /** Battery voltage, V. It sets the plates only while connected. */
  battery: number;
  /** Charge on the plates when disconnected, C. Ignored while connected. */
  heldCharge: number;
}

/** C = kappa eps0 A / d. */
export const capacitance = (p: Pick<Plates, 'area' | 'gap' | 'kappa'>): number => (p.kappa * EPS0 * p.area) / p.gap;

export interface PlateState {
  C: number;
  V: number;
  Q: number;
  /** Uniform field between the plates, V/m. */
  E: number;
  /** Stored energy, J. */
  U: number;
  /** Energy per volume, J/m^3. */
  u: number;
}

export function plateState(p: Plates): PlateState {
  const C = capacitance(p);
  const Q = p.connected ? C * p.battery : p.heldCharge;
  const V = Q / C;
  const E = V / p.gap;
  return { C, V, Q, E, U: 0.5 * Q * V, u: 0.5 * p.kappa * EPS0 * E * E };
}

/** Connect or disconnect the battery. Disconnecting traps the charge that is there now. */
export const setConnected = (p: Plates, connected: boolean): Plates =>
  connected ? { ...p, connected } : { ...p, connected, heldCharge: plateState(p).Q };
