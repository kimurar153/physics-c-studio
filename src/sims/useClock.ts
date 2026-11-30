import { useCallback, useEffect, useRef, useState } from 'react';

export interface Clock {
  t: number;
  playing: boolean;
  /** Play or pause. Playing a finished run starts it over. */
  toggle: () => void;
  /** Stop and go back to t = 0. */
  reset: () => void;
  /** Go back to t = 0, and keep playing if it was. */
  rewind: () => void;
}

/** A simulated clock that gains `rate` seconds per real second while playing, and stops at `end`. */
export function useClock(rate: number, end = Infinity): Clock {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const now = useRef(0);

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function frame(stamp) {
      // A frame stamp can be a hair before `last`, and a hidden tab can return after minutes.
      const dt = Math.min(Math.max((stamp - last) / 1000, 0), 0.1);
      last = stamp;
      now.current = Math.min(now.current + dt * rate, end);
      setT(now.current);
      if (now.current >= end) setPlaying(false);
      else raf = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing, rate, end]);

  const rewind = useCallback(() => {
    now.current = 0;
    setT(0);
  }, []);
  const reset = useCallback(() => {
    rewind();
    setPlaying(false);
  }, [rewind]);
  const toggle = useCallback(() => {
    if (!playing && now.current >= end) rewind();
    setPlaying(!playing);
  }, [playing, end, rewind]);

  return { t, playing, toggle, reset, rewind };
}
