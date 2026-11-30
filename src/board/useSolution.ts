import { findArtifacts, noArtifacts, type Artifacts } from '../sim/artifacts';
import { diagnose, UNBOUNDED_CODES, type Problem } from '../sim/diagnose';
import { solveSteady } from '../sim/steady';
import type { Simulation } from '../sim/simulation';
import type { CircuitElement, SolveMode, SolveResult } from '../sim/types';
import { wireCurrents } from '../sim/wires';
import { useCircuitStore } from '../store/circuitStore';
import { labelsFor, partInfo } from './boardModel';

export interface Solution {
  result: SolveResult;
  /** Current a -> b through each wire and switch, from Kirchhoff's junction rule. */
  wireI: Record<string, number>;
  /** Plain-language problems for the error banner, with the parts involved. */
  problems: Problem[];
  /** Parts whose voltage or current reading is not a physical number right now. */
  artifacts: Artifacts;
}

// Several components read the solution every frame. Cache one solve per board state.
let cache: { elements: CircuitElement[]; mode: SolveMode; tick: number; sim: Simulation; value: Solution } | null = null;

function solve(elements: CircuitElement[], mode: SolveMode, sim: Simulation, tick: number): Solution {
  if (cache && cache.elements === elements && cache.mode === mode && cache.tick === tick && cache.sim === sim) {
    return cache.value;
  }
  // DC: steady state. Transient: the circuit right now, from the simulation's stored state.
  const result = mode === 'dc' ? solveSteady(elements) : sim.instant(elements);
  const labels = labelsFor(elements);
  const byId = new Map(elements.map((e) => [e.id, e]));
  const label = (id: string) => labels[id] ?? partInfo(byId.get(id)?.type ?? 'W').name.toLowerCase();
  const problems = diagnose(elements, result, { mode, label, state: mode === 'tran' ? sim.state : undefined });
  const wireI = wireCurrents(elements, result);
  // Only look for artifacts when a problem says an ideal part is doing the impossible. In Time
  // mode that costs one extra solve per frame, only while the circuit has such a problem.
  const unbounded = problems.some((p) => UNBOUNDED_CODES.has(p.code));
  const artifacts = unbounded
    ? findArtifacts(elements, result, problems, mode === 'tran' ? sim.finerInstant(elements) : undefined)
    : noArtifacts();
  const value = { result, wireI, problems, artifacts };
  cache = { elements, mode, tick, sim, value };
  return value;
}

/** Solution of the current board, recomputed when parts change or the simulation advances. */
export function useSolution(): Solution {
  const elements = useCircuitStore((s) => s.elements);
  const mode = useCircuitStore((s) => s.mode);
  const sim = useCircuitStore((s) => s.sim);
  const tick = useCircuitStore((s) => s.simTick);
  return solve(elements, mode, sim, tick);
}
