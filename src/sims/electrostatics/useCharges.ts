import { useState } from 'react';
import type { Vec } from '../view';
import type { Charge } from './model';
import { addCharge, moveCharge, removeCharge, SETUPS, type SetupName } from './setups';

/** Charges a student can drag, add, and change, shared by the three electrostatics sims. */
export function useCharges(initial: SetupName) {
  const [charges, setCharges] = useState<Charge[]>(SETUPS[initial]);
  const [setup, setSetup] = useState<SetupName | null>(initial);
  const [selected, setSelected] = useState(0);
  // Functional updates, so two fingers dragging two charges cannot undo each other.
  const change = (f: (c: Charge[]) => Charge[]) => {
    setCharges(f);
    setSetup(null);
  };
  return {
    charges,
    setup,
    selected,
    select: setSelected,
    load: (name: SetupName) => {
      setCharges(SETUPS[name]);
      setSetup(name);
      setSelected(0);
    },
    move: (k: number, p: Vec) => change((c) => moveCharge(c, k, p)),
    setQ: (q: number) => change((c) => c.map((x, j) => (j === selected ? { ...x, q } : x))),
    add: () => {
      change(addCharge);
      setSelected(charges.length < addCharge(charges).length ? charges.length : selected);
    },
    remove: () => {
      change((c) => removeCharge(c, selected));
      setSelected(0);
    },
  };
}

export type ChargeSet = ReturnType<typeof useCharges>;
