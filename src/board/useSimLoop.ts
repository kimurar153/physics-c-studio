import { useEffect } from 'react';
import { STEPS_PER_SECOND_AT_1X, useCircuitStore } from '../store/circuitStore';
import { stepsForFrame } from './boardModel';

/** Advances the transient simulation in real time while it is playing. */
export function useSimLoop() {
  const running = useCircuitStore((s) => s.running);

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let owed = 0;
    let raf = requestAnimationFrame(function frame(now) {
      const s = useCircuitStore.getState();
      const step = stepsForFrame(owed, now - last, s.speed, STEPS_PER_SECOND_AT_1X, s.sim.substeps);
      last = now;
      owed = step.owed;
      if (step.n > 0) s.advance(step.n);
      raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [running]);
}
