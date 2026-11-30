// Objects rolling without slipping down an incline. No React here.
//
// For a round object with I = beta m R^2, static friction supplies the torque, and Newton's laws
// for translation and rotation together give
//
//   a = g sin(theta) / (1 + beta)
//
// whatever the mass or radius. Starting from rest, the time to roll a length L is sqrt(2 L / a), and
// the speed at the bottom is sqrt(2 g h / (1 + beta)) with h = L sin(theta). A fraction
// beta / (1 + beta) of the kinetic energy is rotational. Rolling needs a friction force
// f = beta m a, so the coefficient of static friction must be at least beta tan(theta) / (1 + beta).
// A frictionless block (beta = 0) slides with a = g sin(theta).

export const SHAPES = {
  block: { name: 'Sliding block', beta: 0, inertia: 'slides, does not turn' },
  sphere: { name: 'Solid sphere', beta: 2 / 5, inertia: 'I = 2/5 mR²' },
  disk: { name: 'Solid cylinder', beta: 1 / 2, inertia: 'I = 1/2 mR²' },
  shell: { name: 'Hollow sphere', beta: 2 / 3, inertia: 'I = 2/3 mR²' },
  hoop: { name: 'Hoop', beta: 1, inertia: 'I = mR²' },
} as const;

export type ShapeId = keyof typeof SHAPES;

const rad = (deg: number) => (deg * Math.PI) / 180;

export const rollingAcceleration = (beta: number, angle: number, g: number): number => (g * Math.sin(rad(angle))) / (1 + beta);

export const timeDown = (beta: number, angle: number, L: number, g: number): number => Math.sqrt((2 * L) / rollingAcceleration(beta, angle, g));

export const speedAtBottom = (beta: number, angle: number, L: number, g: number): number =>
  Math.sqrt((2 * g * L * Math.sin(rad(angle))) / (1 + beta));

export const rotationalFraction = (beta: number): number => beta / (1 + beta);

/** The least coefficient of static friction that keeps it rolling without slipping. */
export const minFriction = (beta: number, angle: number): number => (beta * Math.tan(rad(angle))) / (1 + beta);

/** Distance along the incline at time t, held at L once it reaches the bottom. */
export const distanceAt = (beta: number, angle: number, L: number, g: number, t: number): number =>
  Math.min((rollingAcceleration(beta, angle, g) * t * t) / 2, L);
