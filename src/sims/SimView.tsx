import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { SIM_TITLES, type SimId } from './ids';

/** Each interactive loads only when a page shows it. */
const SIMS: Record<SimId, LazyExoticComponent<ComponentType>> = {
  projectile: lazy(() => import('./projectile/Projectile')),
  'terminal-velocity': lazy(() => import('./terminal-velocity/TerminalVelocity')),
  'energy-curve': lazy(() => import('./energy-curve/EnergyCurve')),
  collisions: lazy(() => import('./collisions/Collisions')),
  atwood: lazy(() => import('./atwood/Atwood')),
  rolling: lazy(() => import('./rolling/Rolling')),
  oscillator: lazy(() => import('./oscillator/Oscillator')),
  'field-lines': lazy(() => import('./electrostatics/FieldLines')),
  'gauss-surface': lazy(() => import('./electrostatics/GaussSurface')),
  equipotential: lazy(() => import('./electrostatics/Equipotential')),
  'plate-explorer': lazy(() => import('./plate-explorer/PlateExplorer')),
  'charged-particle': lazy(() => import('./charged-particle/ChargedParticle')),
  'wire-field': lazy(() => import('./wire-field/WireField')),
  'sliding-rod': lazy(() => import('./sliding-rod/SlidingRod')),
};

export function SimView({ id, heading: Heading = 'h3' }: { id: SimId; heading?: 'h2' | 'h3' }) {
  const Sim = SIMS[id];
  return (
    <section aria-label={SIM_TITLES[id]} className="w-full space-y-3 rounded-lg border border-slate-200 bg-white p-4" data-testid={`sim-${id}`}>
      <Heading className="font-semibold">{SIM_TITLES[id]}</Heading>
      <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
        <Sim />
      </Suspense>
    </section>
  );
}
