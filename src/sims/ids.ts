// Every non-circuit interactive, by id. No React here, so the content parser can check that a
// unit's `sim:<id>` exists. Components are registered in src/sims/SimView.tsx.

export const SIM_TITLES = {
  projectile: 'Projectile launcher',
  'terminal-velocity': 'Falling with drag',
  'energy-curve': 'Potential energy curve explorer',
  collisions: 'Cart collisions',
  atwood: 'Atwood machine with a massive pulley',
  rolling: 'Rolling race down an incline',
  oscillator: 'Springs and pendulums',
  'field-lines': 'Electric field lines',
  'gauss-surface': 'Gaussian surface explorer',
  equipotential: 'Equipotential map',
  'plate-explorer': 'Parallel plate explorer',
  'charged-particle': 'Charged particle in a magnetic field',
  'wire-field': 'Magnetic field of wires and solenoids',
  'sliding-rod': 'Sliding rod on rails',
} as const;

export type SimId = keyof typeof SIM_TITLES;

export const isSimId = (id: string): id is SimId => Object.hasOwn(SIM_TITLES, id);
