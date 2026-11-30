// SI prefix parser and formatter. Ported from starter/src/sim/units.js. No React here.

const PREFIX: Record<string, number> = {
  p: 1e-12,
  n: 1e-9,
  u: 1e-6,
  'µ': 1e-6,
  m: 1e-3,
  '': 1,
  k: 1e3,
  K: 1e3,
  M: 1e6,
  G: 1e9,
};

export const UNIT = { R: 'Ω', C: 'F', L: 'H', V: 'V', I: 'A', P: 'W' } as const;

/** Parse strings like "4.7k", "100uF", "10 mH", "1meg". Returns NaN on failure. */
export function parseSI(str: string | number, unit = ''): number {
  const m = String(str)
    .trim()
    .match(/^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)\s*(.*)$/i);
  if (!m) return NaN;
  const num = parseFloat(m[1]);
  let suffix = m[2].trim();
  if (/^meg/i.test(suffix)) return num * 1e6;
  if (unit && suffix.length > 0 && suffix.slice(-unit.length).toLowerCase() === unit.toLowerCase()) {
    suffix = suffix.slice(0, -unit.length);
  }
  if (/^ohms?$/i.test(suffix)) suffix = '';
  else if (/ohms?$/i.test(suffix)) suffix = suffix.replace(/ohms?$/i, '');
  if (suffix.length > 1) return NaN;
  if (!(suffix in PREFIX)) return NaN;
  return num * PREFIX[suffix];
}

const STEPS: [number, string][] = [
  [1e9, 'G'],
  [1e6, 'M'],
  [1e3, 'k'],
  [1, ''],
  [1e-3, 'm'],
  [1e-6, 'µ'],
  [1e-9, 'n'],
  [1e-12, 'p'],
];

export function fmtSI(v: number | null | undefined, unit = '', digits = 3): string {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  const a = Math.abs(v);
  if (a < 1e-13) return `0 ${unit}`.trim();
  for (const [s, p] of STEPS) {
    if (a >= s * 0.9995) {
      const scaled = v / s;
      return `${Number(scaled.toPrecision(digits))} ${p}${unit}`;
    }
  }
  return `${Number((v / 1e-12).toPrecision(digits))} p${unit}`;
}
