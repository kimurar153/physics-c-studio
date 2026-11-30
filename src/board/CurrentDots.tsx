import { useEffect, useRef, useState } from 'react';
import type { CircuitElement, SolveResult } from '../sim/types';
import { useCircuitStore } from '../store/circuitStore';
import { advancePhase, dotOffsets, dotSpeed, GRID } from './boardModel';

interface Props {
  elements: CircuitElement[];
  result: SolveResult;
  wireI: Record<string, number>;
  /** Parts whose current is not a real value right now: no dots, and left out of the scaling. */
  fakeCurrent: Set<string>;
}

/**
 * Dots that flow along every part in the direction of conventional current. Speed is
 * proportional to current: the largest current on the board (in Time mode, the largest since
 * the run started) moves fastest.
 * Dots freeze while a transient simulation is paused.
 */
export function CurrentDots({ elements, result, wireI, fakeCurrent }: Props) {
  const mode = useCircuitStore((s) => s.mode);
  const running = useCircuitStore((s) => s.running);
  const sim = useCircuitStore((s) => s.sim);
  const moving = mode === 'dc' || running;

  // Distance travelled so far along each part, in pixels.
  const phase = useRef(new Map<string, number>());
  const [, setFrame] = useState(0);

  const currents = new Map<string, number>();
  let iMax = 0;
  if (result.ok) {
    for (const e of elements) {
      if (e.type === 'GND' || e.type === 'VM' || fakeCurrent.has(e.id)) continue;
      const i = result.elI[e.id] ?? wireI[e.id];
      if (i === undefined || i === null || !Number.isFinite(i)) continue;
      currents.set(e.id, i);
      iMax = Math.max(iMax, Math.abs(i));
    }
  }
  // In Time mode, scale to the largest current since the run started, so dots slow down
  // as a capacitor charges instead of always moving at full speed.
  const iRef = mode === 'tran' ? Math.max(iMax, sim.peakI) : iMax;

  // Latest speeds for the animation loop, without restarting it on every solve.
  const speeds = useRef(new Map<string, number>());
  useEffect(() => {
    const next = new Map<string, number>();
    for (const [id, i] of currents) next.set(id, dotSpeed(i, iRef));
    speeds.current = next;
  });

  useEffect(() => {
    if (!moving) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function frame(now) {
      const dtWall = Math.min((now - last) / 1000, 0.1);
      last = now;
      for (const [id, v] of speeds.current) {
        if (v === 0) continue;
        phase.current.set(id, advancePhase(phase.current.get(id) ?? 0, v, dtWall));
      }
      setFrame((f) => f + 1);
      raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [moving]);

  return (
    <g pointerEvents="none" data-testid="current-dots">
      {elements.map((e) => {
        const i = currents.get(e.id);
        if (i === undefined || dotSpeed(i, iRef) === 0) return null;
        const ax = e.a[0] * GRID;
        const ay = e.a[1] * GRID;
        const len = Math.hypot(e.b[0] * GRID - ax, e.b[1] * GRID - ay);
        if (len === 0) return null;
        const ux = (e.b[0] * GRID - ax) / len;
        const uy = (e.b[1] * GRID - ay) / len;
        return (
          <g key={e.id} data-part={e.id}>
            {dotOffsets(phase.current.get(e.id) ?? 0, len).map((s) => (
              <circle key={s} cx={ax + ux * s} cy={ay + uy * s} r={2.6} fill="#f59e0b" />
            ))}
          </g>
        );
      })}
    </g>
  );
}
