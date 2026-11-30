import { describe, expect, it } from 'vitest';
import { fmtSI, parseSI } from '../src/sim/units';

const near = (got: number, want: number, tol = 1e-3) =>
  expect(Math.abs(got - want)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(want)));

describe('parseSI (starter checks)', () => {
  it('parses 4.7k', () => near(parseSI('4.7k', 'Ω'), 4700));
  it('parses 100uF', () => near(parseSI('100uF', 'F'), 1e-4));
  it('parses 10m', () => near(parseSI('10m', 'H'), 0.01));
  it('parses 5mA', () => near(parseSI('5mA', 'A'), 0.005));
  it('parses 1meg', () => near(parseSI('1meg', 'Ω'), 1e6));
});

describe('parseSI (extra)', () => {
  it('handles spaces, µ, and ohm words', () => {
    near(parseSI('10 mH', 'H'), 0.01);
    near(parseSI('47µ', 'F'), 47e-6);
    near(parseSI('220 ohms', 'Ω'), 220);
    near(parseSI('-3.3', 'V'), -3.3);
  });
  it('returns NaN for junk', () => {
    expect(parseSI('abc', 'Ω')).toBeNaN();
    expect(parseSI('5xyz', 'Ω')).toBeNaN();
    expect(parseSI('', 'Ω')).toBeNaN();
  });
});

describe('fmtSI', () => {
  it('matches the starter output', () => {
    expect(fmtSI(0.0063, 'A')).toBe('6.3 mA');
    expect(fmtSI(4700, 'Ω')).toBe('4.7 kΩ');
    expect(fmtSI(1e-4, 'F')).toBe('100 µF');
  });
  it('handles zero and missing values', () => {
    expect(fmtSI(0, 'V')).toBe('0 V');
    expect(fmtSI(null, 'V')).toBe('—');
    expect(fmtSI(NaN, 'V')).toBe('—');
  });
});
