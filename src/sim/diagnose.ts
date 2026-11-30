// Plain-language circuit problems for the error banners. No React here.
//
// The solver can only say "no unique solution". This looks at how the parts are connected and
// names the parts that cause the trouble, so a student knows what to fix.
//
//   short          a battery (or ammeter, or DC inductor) whose ends are joined with no resistance
//   fight          a loop made only of batteries (plus wires, ammeters, DC inductors)
//   impulse        Time mode: a battery straight across a capacitor (unbounded charging current)
//   noPath         a current source whose current has nowhere to go
//   seriesSources  current sources in series (the voltage between them is undefined)
//   forced         Time mode: a current source forces an inductor's current to jump
//   spark          Time mode: an inductor's current was cut off, so its voltage is enormous
//   dangling       a part with an end that touches nothing
//   island         parts not connected to the grounded part of the circuit
//   noGround       no ground symbol on the board
//   unsolved       the solver failed and none of the above explains why

import { keyOf } from './solver';
import type { CircuitElement, SolveMode, SolveResult, TransientState } from './types';

export type Severity = 'error' | 'warning';

export type ProblemCode =
  | 'short'
  | 'fight'
  | 'impulse'
  | 'noPath'
  | 'seriesSources'
  | 'forced'
  | 'spark'
  | 'dangling'
  | 'island'
  | 'noGround'
  | 'unsolved';

export interface Problem {
  severity: Severity;
  code: ProblemCode;
  message: string;
  /** Ids of the parts involved, for highlighting. */
  parts: string[];
}

/**
 * Problems where an ideal part is asked to do the impossible, so some readings only reflect the
 * solver's step size or leakage conductance. While one of these is present the board looks for
 * such readings (artifacts.ts) and shows "not a real value" instead of a number.
 */
export const UNBOUNDED_CODES: ReadonlySet<ProblemCode> = new Set(['impulse', 'noPath', 'seriesSources', 'forced', 'spark']);

export interface DiagnoseOptions {
  mode?: SolveMode;
  /** Display name for a part, such as "R1". Defaults to its id. */
  label?: (id: string) => string;
  /** Time mode: the stored capacitor voltages and inductor currents the result was solved from. */
  state?: TransientState;
}

class DSU {
  private parent = new Map<string, string>();
  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let r = x;
    while (this.parent.get(r) !== r) r = this.parent.get(r)!;
    let c = x;
    while (this.parent.get(c) !== r) {
      const n = this.parent.get(c)!;
      this.parent.set(c, r);
      c = n;
    }
    return r;
  }
  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

const isConductor = (e: CircuitElement) => e.type === 'W' || (e.type === 'SW' && e.closed === true);

/** List the names in a sentence: "R1", "R1 and R2", "R1, R2, and R3", "R1, R2, R3, and 2 more". */
function nameList(names: string[]): string {
  const shown = names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} more`] : names;
  if (shown.length <= 1) return shown.join('');
  if (shown.length === 2) return `${shown[0]} and ${shown[1]}`;
  return `${shown.slice(0, -1).join(', ')}, and ${shown.at(-1)}`;
}

/**
 * Loops made only of the given parts (joined by wires). Grows a forest of those parts; a part
 * whose two nodes are already connected closes a loop, returned as the part ids around it.
 */
function zeroResistanceLoops(parts: CircuitElement[], node: (p: CircuitElement['a']) => string): string[][] {
  const forest = new DSU();
  const adj = new Map<string, { to: string; id: string }[]>();
  const pathBetween = (from: string, to: string): string[] => {
    const prev = new Map<string, { node: string; id: string } | null>([[from, null]]);
    const queue = [from];
    while (queue.length) {
      const k = queue.shift()!;
      if (k === to) break;
      for (const { to: nx, id } of adj.get(k) ?? []) {
        if (prev.has(nx)) continue;
        prev.set(nx, { node: k, id });
        queue.push(nx);
      }
    }
    const ids: string[] = [];
    for (let k = to; prev.get(k); k = prev.get(k)!.node) ids.push(prev.get(k)!.id);
    return ids;
  };
  const loops: string[][] = [];
  const used = new Set<string>();
  for (const e of parts) {
    const a = node(e.a);
    const b = node(e.b);
    if (forest.find(a) === forest.find(b)) {
      const loop = [e.id, ...(a === b ? [] : pathBetween(a, b))];
      if (loop.some((id) => used.has(id))) continue;
      loop.forEach((id) => used.add(id));
      loops.push(loop);
      continue;
    }
    forest.union(a, b);
    for (const [x, y] of [
      [a, b],
      [b, a],
    ]) {
      if (!adj.has(x)) adj.set(x, []);
      adj.get(x)!.push({ to: y, id: e.id });
    }
  }
  return loops;
}

export function diagnose(elements: CircuitElement[], result: SolveResult, opts: DiagnoseOptions = {}): Problem[] {
  const mode = opts.mode ?? 'dc';
  const name = opts.label ?? ((id: string) => id);
  const names = (es: CircuitElement[]) => nameList(es.map((e) => name(e.id)));
  const problems: Problem[] = [];
  const parts = elements.filter((e) => e.type !== 'GND');
  if (parts.length === 0) return problems;
  const byId = new Map(elements.map((e) => [e.id, e]));

  // Nodes: grid points joined by wires and closed switches (what the solver merges).
  const node = new DSU();
  for (const e of elements) {
    node.find(keyOf(e.a));
    node.find(keyOf(e.b));
    if (isConductor(e)) node.union(keyOf(e.a), keyOf(e.b));
  }
  const grounds = elements.filter((e) => e.type === 'GND');
  for (const g of grounds.slice(1)) node.union(keyOf(grounds[0].a), keyOf(g.a));
  const n = (p: CircuitElement['a']) => node.find(keyOf(p));

  // Islands: which parts touch each other at all (through any part).
  const touch = new DSU();
  for (const e of elements) touch.union(n(e.a), n(e.b));
  const sameIsland = (x: CircuitElement, y: CircuitElement) => touch.find(n(x.a)) === touch.find(n(y.a));

  /** Do a's two ends connect through parts that carry current, leaving out `skip`? */
  const conducts = (e: CircuitElement) =>
    e.type === 'R' || e.type === 'B' || e.type === 'V' || e.type === 'AM' || e.type === 'L' || (e.type === 'C' && mode === 'tran');
  const pathAround = (part: CircuitElement, withCurrentSources: boolean) => {
    const d = new DSU();
    for (const e of elements) {
      if (e.id === part.id) continue;
      if (conducts(e) || (withCurrentSources && e.type === 'I')) d.union(n(e.a), n(e.b));
    }
    return d.find(n(part.a)) === d.find(n(part.b));
  };

  // 1. Zero resistance loops: batteries, ammeters, and (in DC) inductors joined only by wires.
  const zeroR = elements.filter((e) => e.type === 'V' || e.type === 'AM' || (e.type === 'L' && mode === 'dc'));
  for (const loop of zeroResistanceLoops(zeroR, n)) problems.push(zeroResistanceProblem(loop, byId, name));

  // 1b. Time mode: a battery straight across a capacitor charges it with an unbounded spike.
  if (mode === 'tran') {
    const withCaps = elements.filter((e) => e.type === 'V' || e.type === 'AM' || e.type === 'C');
    for (const loop of zeroResistanceLoops(withCaps, n)) {
      const es = loop.map((id) => byId.get(id)!);
      const caps = es.filter((e) => e.type === 'C');
      const bats = es.filter((e) => e.type === 'V');
      if (!caps.length || !bats.length) continue; // capacitors alone in parallel are fine
      problems.push({
        severity: 'warning',
        code: 'impulse',
        message: `Battery ${names(bats)} is connected straight across capacitor ${names(caps)} with no resistance, so the capacitor charges instantly with an unbounded current spike. Add a resistor to see a real charging curve.`,
        parts: loop,
      });
    }
  }

  // 2. Current sources whose current has nowhere to go.
  const handledSources = new Set<string>();
  for (const src of elements.filter((e) => e.type === 'I' && e.value !== 0)) {
    if (handledSources.has(src.id) || pathAround(src, false)) continue;
    if (pathAround(src, true)) {
      // The only way around goes through other current sources. Group the sources in the same
      // situation (stuck, but connected through sources); a source stuck behind an open switch
      // is not part of it and gets its own "no path" message below.
      const group = elements.filter(
        (e) => e.type === 'I' && e.value !== 0 && sameIsland(e, src) && !pathAround(e, false) && pathAround(e, true),
      );
      group.forEach((e) => handledSources.add(e.id));
      const pair = (e: CircuitElement) => [n(e.a), n(e.b)].sort().join('|');
      const parallel = group.every((e) => pair(e) === pair(src));
      // A source carries its current from a to b, so it delivers it into node b.
      const top = n(src.b);
      const net = group.reduce((s, e) => s + (n(e.b) === top ? e.value : 0) - (n(e.a) === top ? e.value : 0), 0);
      const circulating = parallel && Math.abs(net) <= 1e-12 + 1e-9 * Math.abs(src.value);
      problems.push(
        circulating
          ? {
              severity: 'error',
              code: 'seriesSources',
              message: `Current sources ${names(group)} push equal currents around a loop with nothing else in it. The current is consistent, but the voltage across them is undefined. Add a resistor across them.`,
              parts: group.map((e) => e.id),
            }
          : parallel
          ? {
              severity: 'error',
              code: 'noPath',
              message: `Current sources ${names(group)} are in parallel with nothing else to carry their current, so their combined current has nowhere to go. Add a resistor across them.`,
              parts: group.map((e) => e.id),
            }
          : {
              severity: 'error',
              code: 'seriesSources',
              message: `Current sources ${names(group)} are in series. Each one forces its own current, so the voltage between them is undefined (and if their values differ, the junction rule cannot be met). Replace one with a resistor.`,
              parts: group.map((e) => e.id),
            },
      );
      continue;
    }
    handledSources.add(src.id);
    const blockers = elements.filter(
      (e) => sameIsland(e, src) && ((e.type === 'SW' && !e.closed) || (e.type === 'C' && mode === 'dc') || e.type === 'VM'),
    );
    const hint = blockers.length ? ` Check ${names(blockers)}.` : '';
    const capNote = blockers.some((e) => e.type === 'C') ? ' In steady state a capacitor passes no current.' : '';
    problems.push({
      severity: 'error',
      code: 'noPath',
      message: `Current source ${name(src.id)} has no complete path for its current, so the voltage across it is meaningless.${hint}${capNote}`,
      parts: [src.id],
    });
  }

  // 3. Time mode: inductors whose current is cut off or forced to jump.
  // Known limitation: if the solver's leakage conductance (GMIN) outweighs an inductor's h/L
  // (time constants about 10^7 apart on one board), a forced inductor current barely moves in
  // the instant solve, so 'forced' is missed. A spark is still caught by its current.
  if (mode === 'tran' && result.ok) {
    for (const l of elements.filter((e) => e.type === 'L')) {
      if (pathAround(l, false)) continue; // a real path (even through a large resistor) is physics, not a problem
      const i = result.elI[l.id];
      if (pathAround(l, true)) {
        // The only path is through current sources, which set the inductor current. If that
        // differs from the stored current, the current must jump. Comparing currents (not the
        // solver's voltage, which depends on its step size) makes this independent of dt.
        const before = opts.state?.iL[l.id] ?? 0;
        const jumps = i !== null && Math.abs(i - before) > 1e-9 + 1e-6 * Math.abs(i);
        if (!jumps) continue;
        const srcs = elements.filter((e) => e.type === 'I' && sameIsland(e, l));
        problems.push({
          severity: 'warning',
          code: 'forced',
          message: `Current source ${names(srcs)} forces the current through inductor ${name(l.id)} to jump instantly. An inductor resists that with V = L di/dt, which is unbounded at that instant. Add a resistor across ${name(l.id)} to give it a gentler path.`,
          parts: [l.id, ...srcs.map((e) => e.id)],
        });
      } else if (i !== null && Math.abs(i) > 1e-9) {
        problems.push({
          severity: 'warning',
          code: 'spark',
          message: `The current through ${name(l.id)} was cut off instantly. An inductor resists that with a huge voltage (V = L di/dt), which in a real circuit makes a spark. Close the switch or give the current another path.`,
          parts: [l.id],
        });
      }
    }
  }

  // 4. Dangling ends: a part terminal at a node that nothing else touches.
  const touches = new Map<string, number>();
  for (const e of elements) {
    if (isConductor(e)) continue;
    const ends = e.type === 'GND' ? [e.a] : [e.a, e.b];
    for (const p of ends) touches.set(n(p), (touches.get(n(p)) ?? 0) + 1);
  }
  const dangling = parts.filter((e) => !isConductor(e) && [e.a, e.b].some((p) => (touches.get(n(p)) ?? 0) <= 1));
  if (dangling.length) {
    const one = dangling.length === 1;
    problems.push({
      severity: 'warning',
      code: 'dangling',
      message: `${names(dangling)} ${one ? 'has an end' : 'have ends'} not connected to anything, so no current can flow through ${one ? 'it' : 'them'}.`,
      parts: dangling.map((e) => e.id),
    });
  }

  // 5. Islands, or no ground at all.
  if (grounds.length) {
    const island = parts.filter((e) => !isConductor(e) && !sameIsland(e, grounds[0]));
    if (island.length) {
      const one = island.length === 1;
      problems.push({
        severity: 'warning',
        code: 'island',
        message: `${names(island)} ${one ? 'is' : 'are'} not connected to the grounded circuit, so ${one ? 'its' : 'their'} voltages have no reference. Add a wire or a ground.`,
        parts: island.map((e) => e.id),
      });
    }
  } else {
    const firstV = elements.find((e) => e.type === 'V');
    problems.push({
      severity: 'warning',
      code: 'noGround',
      message: firstV
        ? `No ground symbol, so the − end of ${name(firstV.id)} is treated as 0 V. Place a ground to choose 0 V yourself.`
        : 'No ground symbol, so an arbitrary point is treated as 0 V. Place a ground to choose 0 V yourself.',
      parts: [],
    });
  }

  // 6. Solver failed for a reason the checks above did not find.
  if (!result.ok && !problems.some((p) => p.severity === 'error')) {
    problems.push({
      severity: 'error',
      code: 'unsolved',
      message: problems.length
        ? 'This circuit has no unique solution. Fixing the warnings below may solve it.'
        : 'This circuit has no unique solution. Look for a loop of batteries, a shorted source, or parts joined only to each other.',
      parts: [],
    });
  }

  return problems;
}

function zeroResistanceProblem(loop: string[], byId: Map<string, CircuitElement>, name: (id: string) => string): Problem {
  const parts = loop.map((id) => byId.get(id)!);
  const batteries = parts.filter((e) => e.type === 'V');
  const ammeters = parts.filter((e) => e.type === 'AM');
  const inductors = parts.filter((e) => e.type === 'L');
  const names = (es: CircuitElement[]) => nameList(es.map((e) => name(e.id)));
  let message: string;
  let code: ProblemCode = 'short';

  if (parts.length === 1) {
    const [e] = parts;
    if (e.type === 'V') message = `Battery ${name(e.id)} is shorted: a wire connects its + and − ends directly. An ideal battery would push unlimited current.`;
    else if (e.type === 'AM') message = `Ammeter ${name(e.id)} is bypassed by a wire, so the current splits in an undefined way. Remove the wire or move the meter.`;
    else message = `Inductor ${name(e.id)} is shorted by a wire. In steady state both act like wires, so the current split is undefined.`;
  } else if (batteries.length >= 2) {
    code = 'fight';
    message = `Batteries ${names(batteries)} form a loop with no resistance. Ideal batteries in parallel fight each other (or, if equal, share current in an undefined way). Add a resistor to the loop.`;
  } else if (batteries.length === 1 && ammeters.length && !inductors.length) {
    message = `Ammeter ${names(ammeters)} is connected straight across battery ${names(batteries)}. An ammeter has zero resistance, so this is a short. Put the ammeter in series with a part instead.`;
  } else if (batteries.length === 1 && inductors.length) {
    message = `In steady state inductor ${names(inductors)} acts like a wire, so it shorts battery ${names(batteries)}. Add a resistor in series, or switch to Time mode to watch the current grow.`;
  } else {
    message = `${names(parts)} form a loop with no resistance, so the current around it is undefined. Add a resistor to the loop.`;
  }
  return { severity: 'error', code, message, parts: loop };
}
