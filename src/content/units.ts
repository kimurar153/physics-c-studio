// The 13 AP Physics C units in College Board order, from the Study content table in
// PLANNING.md. The list shows every unit even before its notes exist.

export type Course = 'mechanics' | 'em';

export interface UnitInfo {
  unit: number;
  title: string;
  course: Course;
  /** Short topic list for the unit card. */
  topics: string;
  /** The interactive planned for the unit. */
  interactive: string;
}

export const COURSE_NAME: Record<Course, string> = {
  mechanics: 'Mechanics',
  em: 'Electricity and Magnetism',
};

/** Released free response questions on AP Central. The app links to them and never copies them. */
export const AP_CENTRAL_FRQ: Record<Course, string> = {
  mechanics: 'https://apcentral.collegeboard.org/courses/ap-physics-c-mechanics/exam/past-exam-questions',
  em: 'https://apcentral.collegeboard.org/courses/ap-physics-c-electricity-and-magnetism/exam/past-exam-questions',
};

export const UNITS: UnitInfo[] = [
  { unit: 1, course: 'mechanics', title: 'Kinematics', topics: 'Vectors, 1D and 2D motion, calculus links between x, v, a, projectiles, relative motion', interactive: 'Linked x, v, a graphs and a projectile launcher' },
  { unit: 2, course: 'mechanics', title: 'Force and Translational Dynamics', topics: "Center of mass, Newton's laws, free body diagrams, friction, springs, velocity dependent drag, circular motion", interactive: 'Free body diagram builder and a terminal velocity sim' },
  { unit: 3, course: 'mechanics', title: 'Work, Energy, and Power', topics: 'Work as an integral, work energy theorem, F = −dU/dx, energy conservation, power', interactive: 'U(x) graph explorer with energy bars' },
  { unit: 4, course: 'mechanics', title: 'Linear Momentum', topics: 'Impulse, conservation, elastic and inelastic collisions, center of mass motion', interactive: '1D cart collision sim' },
  { unit: 5, course: 'mechanics', title: 'Torque and Rotational Dynamics', topics: 'Rotational kinematics, torque, rotational inertia by integration, parallel axis theorem, equilibrium', interactive: 'Inertia calculator and an Atwood machine with a massive pulley' },
  { unit: 6, course: 'mechanics', title: 'Energy and Momentum of Rotating Systems', topics: 'Rotational KE, rolling, angular momentum and its conservation, orbits', interactive: 'Rolling race down an incline and an orbit sim' },
  { unit: 7, course: 'mechanics', title: 'Oscillations', topics: 'Simple harmonic motion, period and frequency, energy in SHM, simple and physical pendulums', interactive: 'Spring and pendulum sim with x(t) and energy plots' },
  { unit: 8, course: 'em', title: "Electric Charges, Fields, and Gauss's Law", topics: "Coulomb's law, fields of point charges and continuous distributions, flux, Gauss's law", interactive: 'Field line plotter and a Gaussian surface explorer' },
  { unit: 9, course: 'em', title: 'Electric Potential', topics: 'Potential energy, potential from field, equipotentials, potential of distributions', interactive: 'Equipotential map from placed charges' },
  { unit: 10, course: 'em', title: 'Conductors and Capacitors', topics: 'Conductors in equilibrium, capacitance, parallel plates, dielectrics, combinations, stored energy', interactive: 'Parallel plate explorer plus capacitor presets on the board' },
  { unit: 11, course: 'em', title: 'Electric Circuits', topics: "Current, resistivity, power, Kirchhoff's rules, series and parallel, meters, RC circuits", interactive: 'The circuit board' },
  { unit: 12, course: 'em', title: 'Magnetic Fields and Electromagnetism', topics: "Force on moving charges and wires, Biot Savart law, Ampère's law, fields of wires and solenoids", interactive: 'Charged particle in a B field and a wire field viewer' },
  { unit: 13, course: 'em', title: 'Electromagnetic Induction', topics: "Magnetic flux, Faraday's and Lenz's laws, motional EMF, inductance, LR and LC circuits", interactive: 'Sliding rod sim plus RL and LC presets on the board' },
];

export const unitInfo = (n: number): UnitInfo | undefined => UNITS.find((u) => u.unit === n);
