// Mechanics interactives (Milestone 7): each model against a hand calculation within 0.5%.

import { describe, expect, it } from 'vitest';
import { G } from '../src/sims/constants';
import { apexTime, flightAt, flightTime, maxHeight, range } from '../src/sims/projectile/model';
import { fallAt, terminalSpeed, timeConstant } from '../src/sims/terminal-velocity/model';
import { CURVES, energy, trajectory, turningPoint } from '../src/sims/energy-curve/model';
import { afterCollision, centerOfMassVelocity, collisionTime, kinetic, momentum, positionsAt, runEnd } from '../src/sims/collisions/model';
import { kg, niceCeil } from '../src/sims/view';
import { acceleration, atwoodAt, tensions, timeToMove } from '../src/sims/atwood/model';
import { distanceAt, minFriction, rollingAcceleration, rotationalFraction, SHAPES, speedAtBottom, timeDown } from '../src/sims/rolling/model';
import { agm, exactPeriod, pendulumAt, smallAnglePeriod, springAt, springPeriod, type Pendulum } from '../src/sims/oscillator/model';

function near(got: number, want: number, what = '') {
  expect(Math.abs(got - want) / Math.abs(want), `${what} got ${got}, want ${want}`).toBeLessThanOrEqual(5e-3);
}

describe('constants and helpers', () => {
  it('g is the 9.8 m/s^2 students use', () => expect(G).toBe(9.8));
  it('round graph limits and masses in kilograms', () => {
    expect([niceCeil(3.2), niceCeil(10), niceCeil(0.013), niceCeil(0), niceCeil(-1)]).toEqual([5, 10, 0.02, 1, 1]);
    expect([kg(0.5), kg(2), kg(0.1 + 0.2)]).toEqual(['0.5 kg', '2 kg', '0.3 kg']);
  });
});

describe('projectile', () => {
  it('level ground at 45 degrees', () => {
    // Hand calc: v0 = 20 m/s: vx = vy = 14.142 m/s. T = 2 vy / g = 2.886 s, R = v0^2 / g = 40.82 m,
    // H = vy^2 / 2g = 10.20 m, apex at T / 2.
    const l = { v0: 20, angle: 45, h0: 0, g: G };
    near(flightTime(l), 2.8862);
    near(range(l), 40.816);
    near(maxHeight(l), 10.204);
    near(apexTime(l), 1.4431);
    expect(flightAt(l, flightTime(l)).y).toBeCloseTo(0, 9);
  });

  it('from a height, at 30 degrees', () => {
    // Hand calc: vx = 17.321, vy = 10. 10 + 10 t - 4.9 t^2 = 0: t = (10 + sqrt(100 + 196)) / 9.8 =
    // 2.7760 s. R = 17.321 (2.7760) = 48.08 m. H = 10 + 100 / 19.6 = 15.10 m.
    const l = { v0: 20, angle: 30, h0: 10, g: G };
    near(flightTime(l), 2.776);
    near(range(l), 48.082);
    near(maxHeight(l), 15.102);
    // At t = 1 s: x = 17.32 m, y = 10 + 10 - 4.9 = 15.1 m, vy = 10 - 9.8 = 0.2 m/s, ay = -9.8.
    const s = flightAt(l, 1);
    near(s.x, 17.321);
    near(s.y, 15.1);
    near(s.vy, 0.2);
    expect([s.ax, s.ay]).toEqual([0, -G]);
  });

  it('launched level from 4.9 m lands after exactly 1 s', () => {
    // Hand calc: 4.9 = 4.9 t^2, so t = 1 s and R = v0 (1 s).
    const l = { v0: 12, angle: 0, h0: 4.9, g: G };
    near(flightTime(l), 1);
    near(range(l), 12);
    near(maxHeight(l), 4.9);
  });
});

describe('terminal velocity', () => {
  it('approaches mg/b with time constant m/b', () => {
    // Hand calc: m = 0.5 kg, b = 0.25 kg/s: vt = 0.5 (9.8) / 0.25 = 19.6 m/s, tau = 2 s.
    // At t = tau: v = 19.6 (1 - 1/e) = 12.389 m/s, y = vt t - vt tau (1 - 1/e) = 39.2 - 24.779 =
    // 14.421 m, a = g / e = 3.605 m/s^2.
    const f = { m: 0.5, b: 0.25, v0: 0, g: G };
    near(terminalSpeed(f), 19.6);
    near(timeConstant(f), 2);
    const s = fallAt(f, 2);
    near(s.v, 12.389);
    near(s.y, 14.421);
    near(s.a, 3.6053);
    near(s.weight - s.drag, f.m * s.a);
  });

  it('starting faster than terminal speed, it slows down to it', () => {
    // Hand calc: v0 = 30: v(2 s) = 19.6 + 10.4 / e = 23.426 m/s, a = (4.9 - 0.25 (23.426)) / 0.5 = -1.913.
    const s = fallAt({ m: 0.5, b: 0.25, v0: 30, g: G }, 2);
    near(s.v, 23.426);
    near(s.a, -1.913);
  });
});

describe('energy curve', () => {
  it('forces are minus the slope of U', () => {
    for (const c of Object.values(CURVES)) {
      for (let k = 1; k < 10; k++) {
        const x = c.x0 + ((c.x1 - c.x0) * k) / 10;
        const h = 1e-5;
        const slope = (c.U(x + h) - c.U(x - h)) / (2 * h);
        expect(Math.abs(c.F(x) + slope), `${c.name} at ${x}`).toBeLessThan(1e-5 * (1 + Math.abs(slope)));
      }
    }
  });

  it('spring: turning points at the amplitude, and the period 2 pi sqrt(m/k)', () => {
    // Hand calc: k = 8 N/m, m = 1 kg, released at 1.5 m: E = 4 (1.5)^2 = 9 J, turning points at
    // ±1.5 m, period 2 pi / sqrt(8) = 2.2214 s.
    const c = CURVES.spring;
    const E = energy(c, { x: 1.5, v: 0 });
    expect(E).toBe(9);
    near(turningPoint(c, E, 0, -1)!, -1.5);
    near(turningPoint(c, E, 0, 1)!, 1.5);
    const path = trajectory(c, { x: 1.5, v: 0 }, 2.22, 0.01);
    const T = (2 * Math.PI) / Math.sqrt(8);
    // Halfway through, it is at the other turning point; after a period, back where it started.
    near(path[Math.round(T / 2 / 0.01)].x, -1.5);
    for (const p of path) expect(Math.abs(energy(c, p) - E)).toBeLessThan(1e-6);
  });

  it('double well: turning points where U = E', () => {
    // Hand calc: U = 2 (x^2 - 1)^2 = 1 J gives x^2 = 1 ± 0.7071, so x = 0.5412 m and 1.3066 m.
    const c = CURVES['double-well'];
    near(turningPoint(c, 1, 1, -1)!, 0.5412);
    near(turningPoint(c, 1, 1, 1)!, 1.3066);
  });

  it('bond: trapped below 0 J, and escapes above it', () => {
    // Hand calc: U = -2 J means (1 - e)^2 = 1/3 with e = exp(-(x - 1)/0.4), so e = 1 ± 0.57735:
    // x = 1 - 0.4 ln(1.57735) = 0.8177 m and x = 1 - 0.4 ln(0.42265) = 1.3445 m.
    const c = CURVES.bond;
    near(c.U(1), -3);
    near(turningPoint(c, -2, 1, -1)!, 0.8177);
    near(turningPoint(c, -2, 1, 1)!, 1.3445);
    expect(turningPoint(c, 0.5, 1, 1)).toBeNull();
    // Above 0 J it leaves: from 1.2 m at 4 m/s, E = U(1.2) + 8 > 0, and the run stops at the edge.
    const out = trajectory(c, { x: 1.2, v: 4 }, 20);
    expect(out.at(-1)!.x).toBeGreaterThan(c.x1);
    expect(out.length).toBeLessThan(2000);
  });

  it('a hilltop exactly at E is a turning point, not something to step over', () => {
    // Hand calc: double well from x = 1 m at 2 m/s toward the hill: E = 0 + (1/2)(1)(2)^2 = 2 J,
    // exactly U(0). The particle creeps up to x = 0 and stops there, so that is the turning point.
    const c = CURVES['double-well'];
    const E = energy(c, { x: 1, v: -2 });
    expect(turningPoint(c, E, 1, -1)!).toBeCloseTo(0, 6);
    expect(turningPoint(c, E, -1, 1)!).toBeCloseTo(0, 6);
    // Just below it, the hill turns the particle back before the top: E = 1.99 J turns at
    // (x^2 - 1)^2 = 0.995, x = sqrt(1 - 0.99750) = 0.0500 m.
    near(turningPoint(c, 1.99, 1, -1)!, 0.05);
  });

  it('turning points past the range shown are still found', () => {
    // Hand calc: spring from 1.95 m at 4 m/s: E = 4 (1.95)^2 + 8 = 23.21 J, so x = ±sqrt(23.21 / 4)
    // = ±2.409 m. Bond from 0.6 m at -4 m/s: E = 13.86 J, 3 (1 - e)^2 = 16.86 gives e = 3.371 and
    // x = 1 - 0.4 ln 3.3705 = 0.5140 m.
    const E = energy(CURVES.spring, { x: 1.95, v: 4 });
    near(turningPoint(CURVES.spring, E, 1.95, 1)!, 2.4088);
    near(turningPoint(CURVES.spring, E, 1.95, -1)!, -2.4088);
    near(turningPoint(CURVES.bond, energy(CURVES.bond, { x: 0.6, v: -4 }), 0.6, -1)!, 0.514);
  });
});

describe('collisions', () => {
  it('elastic: momentum and kinetic energy both conserved', () => {
    // Hand calc: 2 kg at 3 m/s hits 1 kg at rest. u1 = (6 - 3)/3 = 1 m/s, u2 = (6 + 6)/3 = 4 m/s.
    // p = 6 kg m/s before and after, KE = 9 J before and after.
    const c = { m1: 2, m2: 1, v1: 3, v2: 0, e: 1 };
    const { u1, u2 } = afterCollision(c);
    near(u1, 1);
    near(u2, 4);
    near(momentum(2, u1, 1, u2), 6);
    near(kinetic(2, u1, 1, u2), 9);
    near(centerOfMassVelocity(c), 2);
  });

  it('perfectly inelastic: they move together at the center of mass velocity', () => {
    // Hand calc: both at 6 / 3 = 2 m/s, KE = 6 J, so 3 J is lost.
    const { u1, u2 } = afterCollision({ m1: 2, m2: 1, v1: 3, v2: 0, e: 0 });
    near(u1, 2);
    near(u2, 2);
    near(kinetic(2, u1, 1, u2), 6);
  });

  it('equal masses, elastic, head on: they swap velocities', () => {
    const { u1, u2 } = afterCollision({ m1: 1, m2: 1, v1: 2, v2: -1, e: 1 });
    near(u1, -1);
    near(u2, 2);
  });

  it('positions: they meet when the gap closes, then move apart', () => {
    // Hand calc: gap 2 - 0 - 0.5 = 1.5 m closing at 3 m/s: contact at 0.5 s. At t = 1 s, cart 1 is at
    // 1.5 + 1 (0.5) = 2.0 m and cart 2 at 2 + 4 (0.5) = 4.0 m.
    expect(collisionTime(1.5, 3, 0)).toBe(0.5);
    expect(collisionTime(1.5, 0, 3)).toBe(Infinity);
    const p = positionsAt({ m1: 2, m2: 1, v1: 3, v2: 0, e: 1 }, 0, 2, 0.5, 1);
    near(p.x1, 2);
    near(p.x2, 4);
    expect(p.after).toBe(true);
    // Before contact, each moves at its own velocity: at 0.25 s, 0 + 3 (0.25) = 0.75 m and 2 m.
    const q = positionsAt({ m1: 2, m2: 1, v1: 3, v2: 0, e: 1 }, 0, 2, 0.5, 0.25);
    expect([q.x1, q.x2, q.after]).toEqual([0.75, 2, false]);
  });

  it('the run ends when a cart reaches the end of the track', () => {
    // Hand calc, the sim's defaults: gap 3.5 - 0.5 - 0.6 = 2.4 m closing at 2 m/s, contact at 1.2 s.
    // Cart 2 then moves at 8/3 m/s and its right edge reaches 8 m after (8 - 4.1) / (8/3) = 1.4625 s,
    // at 2.6625 s.
    near(runEnd({ m1: 2, m2: 1, v1: 2, v2: 0, e: 1 }, 0.5, 3.5, 0.6, 8, 6), 2.6625);
    expect(runEnd({ m1: 1, m2: 1, v1: 0, v2: 0, e: 1 }, 0.5, 3.5, 0.6, 8, 6)).toBe(6);
  });
});

describe('Atwood machine with a massive pulley', () => {
  it('acceleration, tensions, and energy', () => {
    // Hand calc: m1 = 1, m2 = 2, disk pulley M = 2 kg, R = 0.1 m: I / R^2 = M / 2 = 1 kg.
    // a = (2 - 1)(9.8) / (1 + 2 + 1) = 2.45 m/s^2. T1 = 1 (9.8 + 2.45) = 12.25 N,
    // T2 = 2 (9.8 - 2.45) = 14.7 N. Torque check: (14.7 - 12.25)(0.1) = 0.245 = I alpha =
    // 0.01 (24.5). After 1 s: d = 1.225 m, v = 2.45 m/s, blocks KE = 1.5 (2.45)^2 = 9.004 J,
    // pulley KE = 0.005 (24.5)^2 = 3.001 J, total 12.005 J = (2 - 1)(9.8)(1.225).
    const s = { m1: 1, m2: 2, M: 2, R: 0.1, g: G };
    near(acceleration(s), 2.45);
    const { T1, T2 } = tensions(s);
    near(T1, 12.25);
    near(T2, 14.7);
    const st = atwoodAt(s, 1);
    near(st.d, 1.225);
    near(st.omega, 24.5);
    near(st.blocksKE, 9.0038);
    near(st.pulleyKE, 3.0013);
    near(st.blocksKE + st.pulleyKE, st.released);
    near(timeToMove(s, 1.225), 1);
  });

  it('the radius does not matter for a disk, and a massless pulley gives equal tensions', () => {
    near(acceleration({ m1: 1, m2: 2, M: 2, R: 0.3, g: G }), 2.45);
    // Hand calc: (2 - 1)(9.8) / 3 = 3.267 m/s^2, T = 1 (9.8 + 3.267) = 13.07 N on both sides.
    const s = { m1: 1, m2: 2, M: 0, R: 0.1, g: G };
    near(acceleration(s), 3.2667);
    near(tensions(s).T1, 13.067);
    near(tensions(s).T2, 13.067);
    expect(timeToMove({ ...s, m2: 1 }, 1)).toBe(Infinity);
  });
});

describe('rolling down an incline', () => {
  it('a solid cylinder on a 30 degree, 2 m incline', () => {
    // Hand calc: a = 9.8 (0.5) / 1.5 = 3.2667 m/s^2, t = sqrt(4 / 3.2667) = 1.1066 s,
    // v = sqrt(2 (9.8)(1.0) / 1.5) = 3.6148 m/s, mu_min = 0.5 tan 30 / 1.5 = 0.19245, a third of
    // its kinetic energy is rotational.
    const b = SHAPES.disk.beta;
    near(rollingAcceleration(b, 30, G), 3.2667);
    near(timeDown(b, 30, 2, G), 1.1066);
    near(speedAtBottom(b, 30, 2, G), 3.6148);
    near(minFriction(b, 30), 0.19245);
    near(rotationalFraction(b), 1 / 3);
    near(distanceAt(b, 30, 2, G, 0.5), 0.40833);
    expect(distanceAt(b, 30, 2, G, 5)).toBe(2);
  });

  it('the finishing order is block, sphere, cylinder, hollow sphere, hoop', () => {
    const order = Object.entries(SHAPES).sort((a, b) => timeDown(a[1].beta, 20, 2, G) - timeDown(b[1].beta, 20, 2, G));
    expect(order.map(([id]) => id)).toEqual(['block', 'sphere', 'disk', 'shell', 'hoop']);
    // Hand calc: a hoop rolls at half of g sin(theta): 9.8 (0.5) / 2 = 2.45 m/s^2.
    near(rollingAcceleration(1, 30, G), 2.45);
    expect(minFriction(0, 30)).toBe(0);
  });
});

describe('oscillators', () => {
  it('spring: period 2 pi sqrt(m/k), energy trades between K and U', () => {
    // Hand calc: m = 0.5 kg, k = 50 N/m: w = 10 rad/s, T = 0.6283 s. A = 0.2 m, E = 25 (0.04) = 1 J.
    // A quarter period later x = 0 and K = 1 J.
    const s = { m: 0.5, k: 50, A: 0.2 };
    near(springPeriod(s), 0.62832);
    const q = springAt(s, Math.PI / 20);
    expect(Math.abs(q.x)).toBeLessThan(1e-12);
    near(q.K, 1);
    near(springAt(s, 0).U, 1);
  });

  it('pendulum: small-angle and exact periods', () => {
    // Hand calc: L = 1 m: T0 = 2 pi sqrt(1 / 9.8) = 2.0071 s. Released at 90 degrees the exact factor
    // is 2 K(sin 45) / pi = 2 (1.85407) / pi = 1.18034, so T = 2.3691 s. At 10 degrees the factor is
    // 1 + 10^2 (pi/180)^2 / 16 + ... = 1.0019.
    const p: Pendulum = { kind: 'simple', L: 1, m: 1, angle: 90, g: G };
    near(smallAnglePeriod(p), 2.0071);
    near(exactPeriod(p), 2.3691);
    near(exactPeriod({ ...p, angle: 10 }) / smallAnglePeriod(p), 1.0019);
    near(agm(1, Math.SQRT1_2), 0.847213);
  });

  it('a uniform rod pivoted at its end swings like a simple pendulum of length 2L/3', () => {
    // Hand calc: T0 = 2 pi sqrt(2 (1) / (3 (9.8))) = 1.6388 s. From 90 degrees the exact factor is
    // 1.18034, so T = 1.9344 s. Its center of mass falls L/2: U = 1 (9.8)(0.5) = 4.9 J at release,
    // all kinetic at the bottom, where K = (1/2)(m L^2 / 3) w^2.
    const rod: Pendulum = { kind: 'rod', L: 1, m: 1, angle: 90, g: G };
    near(smallAnglePeriod(rod), 1.6388);
    near(exactPeriod(rod), 1.9344);
    near(pendulumAt(rod, 0).U, 4.9);
    const bottom = pendulumAt(rod, exactPeriod(rod) / 4);
    near(bottom.K, 4.9);
    near(bottom.omega ** 2 / 6, 4.9);
  });

  it('spring: largest speed A w and largest acceleration A w^2', () => {
    // Hand calc: A = 0.2 m, w = 10 rad/s: v_max = 2 m/s, a_max = 20 m/s^2.
    const s = { m: 0.5, k: 50, A: 0.2 };
    near(Math.abs(springAt(s, Math.PI / 20).v), 2);
    near(Math.abs(springAt(s, 0).a), 20);
  });

  it('pendulum motion: back at minus the release angle half a period later, with energy conserved', () => {
    // Hand calc: from 90 degrees, U = m g L (1 - cos 90) = 9.8 J for m = 1, L = 1. At the bottom,
    // K = 9.8 J.
    const p: Pendulum = { kind: 'simple', L: 1, m: 1, angle: 90, g: G };
    const T = exactPeriod(p);
    const half = pendulumAt(p, T / 2);
    near(half.theta, -Math.PI / 2);
    const quarter = pendulumAt(p, T / 4);
    expect(Math.abs(quarter.theta)).toBeLessThan(1e-3);
    near(quarter.K, 9.8);
    near(pendulumAt(p, 0.37).K + pendulumAt(p, 0.37).U, 9.8);
    near(pendulumAt(p, T + 0.2).theta, pendulumAt(p, 0.2).theta);
  });
});
