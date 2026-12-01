import { useEffect, useState } from 'react';
import { loadAllQuestions, loadUnit, type UnitBundle } from '../content/library';
import type { Question } from '../content/parse';

/** A unit's page content: undefined while loading, null if the unit is not written. */
export function useUnit(n: number): UnitBundle | null | undefined {
  const [state, setState] = useState<{ n: number; value: UnitBundle | null } | null>(null);
  useEffect(() => {
    let live = true;
    if (Number.isInteger(n)) loadUnit(n).then((value) => live && setState({ n, value }));
    return () => {
      live = false;
    };
  }, [n]);
  return state && state.n === n ? state.value : undefined;
}

/** Every unit's questions: undefined while loading. */
export function useAllQuestions(): Map<number, Question[]> | undefined {
  const [all, setAll] = useState<Map<number, Question[]>>();
  useEffect(() => {
    let live = true;
    loadAllQuestions().then((m) => live && setAll(m));
    return () => {
      live = false;
    };
  }, []);
  return all;
}
