// A projectile with no air resistance. No React here.
//
// Launched from height h0 at speed v0 and angle theta above the horizontal, with x along the
// ground and y up: x = vx t, y = h0 + vy0 t - g t^2 / 2. The exact solution, so no time steps.

export interface Launch {
  /** Launch speed, m/s. */
  v0: number;
  /** Launch angle above the horizontal, degrees. */
  angle: number;
  /** Launch height above the ground, m. */
  h0: number;
  /** Free fall acceleration, m/s^2. */
  g: number;
}

export const launchVelocity = ({ v0, angle }: Launch) => {
  const a = (angle * Math.PI) / 180;
  return { vx: v0 * Math.cos(a), vy: v0 * Math.sin(a) };
};

/** Time to land: the later root of h0 + vy t - g t^2 / 2 = 0. */
export function flightTime(l: Launch): number {
  const { vy } = launchVelocity(l);
  return (vy + Math.sqrt(vy * vy + 2 * l.g * l.h0)) / l.g;
}

export const range = (l: Launch): number => launchVelocity(l).vx * flightTime(l);

/** Highest point above the ground. A launch pointing down peaks at the start. */
export function maxHeight(l: Launch): number {
  const { vy } = launchVelocity(l);
  return vy > 0 ? l.h0 + (vy * vy) / (2 * l.g) : l.h0;
}

export const apexTime = (l: Launch): number => Math.max(launchVelocity(l).vy / l.g, 0);

export interface Flight {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
}

/** Where it is at time t, held at the landing point after it lands. */
export function flightAt(l: Launch, t: number): Flight {
  const T = flightTime(l);
  const s = Math.min(Math.max(t, 0), T);
  const { vx, vy } = launchVelocity(l);
  return { x: vx * s, y: Math.max(l.h0 + vy * s - (l.g * s * s) / 2, 0), vx, vy: vy - l.g * s, ax: 0, ay: -l.g };
}
