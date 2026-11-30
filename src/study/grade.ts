// Grading practice answers. No React here, so it can be tested in Node.

import type { NumericQuestion, Question } from '../content/parse';

export type Response = { kind: 'choice'; index: number | null } | { kind: 'number'; text: string };

export interface Result {
  /** 'invalid' means nothing was answered (no choice, or unreadable), so it is not an attempt. */
  status: 'correct' | 'wrong' | 'invalid';
  /** Short feedback line, before the full explanation. */
  feedback: string;
  /** For a wrong multiple choice answer: why that choice is wrong, if the file says. */
  whyWrong?: string;
}

const PREFIX: Record<string, number> = { p: 1e-12, n: 1e-9, µ: 1e-6, u: 1e-6, m: 1e-3, c: 1e-2, k: 1e3, M: 1e6, G: 1e9 };

/** One spelling for units: no spaces, dots, or parentheses ("N m" is "Nm"), ASCII powers, Ω for ohms. */
const canon = (s: string) =>
  s
    .replace(/[\s*·⋅()]+/g, '')
    .replace(/[μ]/g, 'µ')
    .replace(/Ω|ohms?/gi, 'Ω')
    .replace(/\^?2(?!\d)|²/g, '²')
    .replace(/\^?3(?!\d)|³/g, '³');

/**
 * Read a typed answer in the question's unit: "6", "6 V", "6000 mV", "3x10^-6", a Unicode minus,
 * or a bare prefix like "250m" when that cannot be mistaken for the unit. NaN if unreadable.
 * Prefixes are case sensitive, so 5 mV and 5 MV are different answers.
 */
export function readAnswer(text: string, unit: string): number {
  const s = text
    .trim()
    .replace(/[−–]/g, '-')
    // Superscript exponents: 10⁻⁶ becomes 10^-6.
    .replace(/10([⁺⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/, (_m, e: string) => `10^${[...e].map((c) => '0123456789+-'['⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻'.indexOf(c)]).join('')}`)
    // Needs a caret or a sign, so a product like 6x100 or 5*1000 is unreadable, never misread.
    .replace(/\s*[×x*·⋅]\s*10\s*(?:\^\s*\(?([-+]?\d+)\)?|([-+]\d+))/i, (_m, a?: string, b?: string) => `e${a ?? b}`);
  const m = s.match(/^([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)(.*)$/i);
  if (!m) return NaN;
  const num = Number(m[1]);
  const rest = canon(m[2]);
  const u = canon(unit);
  if (rest === '' || rest === u) return num;
  // Mass is the one SI base unit with a prefix of its own, so read it through grams.
  if (u === 'kg') {
    const g = rest.match(/^(.?)g$/);
    if (!g) return NaN;
    return g[1] === '' ? num * 1e-3 : g[1] in PREFIX ? num * PREFIX[g[1]] * 1e-3 : NaN;
  }
  // A prefix on m², m³, or C² would itself be squared or cubed, so those take no prefix.
  if (u !== '' && rest.endsWith(u) && !/^[A-Za-z]+[²³]|^kg|^1|^°/.test(u)) {
    const p = rest.slice(0, -u.length);
    return p in PREFIX ? num * PREFIX[p] : NaN;
  }
  // A bare prefix ("250m") only for units where the letter cannot be read as a unit. "5 G" for a
  // magnetic field would be gauss, so it is not read as giga.
  if (u === 'T' && rest === 'G') return NaN;
  if (/^(V|A|Ω|F|H|C|N|J|W|T|Wb|Hz)$/.test(u) && rest !== 'c' && rest in PREFIX) return num * PREFIX[rest];
  return NaN;
}

/** Floating point slack, so 6.12 counts as exactly 2% from 6. */
const EPS = 1e-9;

function gradeNumber(q: NumericQuestion, text: string): Result {
  if (!text.trim()) return { status: 'invalid', feedback: 'Type a number first.' };
  const value = readAnswer(text, q.unit);
  if (!Number.isFinite(value)) {
    return {
      status: 'invalid',
      feedback: `Could not read "${text.trim()}". Type a number${q.unit ? ` in ${q.unit}` : ''}, such as 0.25 or 2.5e-1.`,
    };
  }
  // A relative error means nothing at zero, so zero answers carry their own absolute tolerance.
  if (q.answer === 0) {
    return Math.abs(value) <= (q.absTolerance ?? 0) ? { status: 'correct', feedback: 'Correct.' } : { status: 'wrong', feedback: 'Not quite.' };
  }
  const limit = q.tolerance * (1 + EPS) + EPS;
  const off = (x: number) => Math.abs(x - q.answer) / Math.abs(q.answer);
  if (off(value) <= limit) return { status: 'correct', feedback: 'Correct.' };
  if (off(-value) <= limit) return { status: 'wrong', feedback: 'Right size, wrong sign.' };
  return { status: 'wrong', feedback: 'Not quite.' };
}

export function gradeAnswer(q: Question, r: Response): Result {
  if (q.type === 'numeric') return gradeNumber(q, r.kind === 'number' ? r.text : '');
  if (r.kind !== 'choice' || r.index === null) return { status: 'invalid', feedback: 'Pick one of the choices first.' };
  if (r.index === q.answer) return { status: 'correct', feedback: 'Correct.' };
  return { status: 'wrong', feedback: 'Not quite.', whyWrong: q.whyWrong?.[String(r.index)] };
}
