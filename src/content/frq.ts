// Free response questions (FRQs): multi-part problems graded by the student against a scoring
// guide. No React here, so the parser is tested in Node.
//
// File format, src/content/frq/unitNN.json (TeX backslashes doubled, as in question files):
//   { "unit": 8, "frqs": [ { "id", "title", "setup", "parts": [ { "label": "a", "prompt",
//     "solution", "rubric": ["1 point for ...", ...] } ] } ] }
// Each rubric line is worth 1 point, so a part is worth as many points as it has lines. `setup`,
// `prompt`, and `solution` are Markdown with $...$ math.

import { texEscapeProblem, type Parsed } from './parse';

export interface FrqPart {
  /** "a", "b", "c", ... in order. */
  label: string;
  prompt: string;
  solution: string;
  /** One line per point. */
  rubric: string[];
}

export interface Frq {
  id: string;
  title: string;
  setup: string;
  parts: FrqPart[];
}

export interface FrqFile {
  unit: number;
  frqs: Frq[];
}

export const frqPoints = (f: Frq): number => f.parts.reduce((s, p) => s + p.rubric.length, 0);

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const nonEmpty = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;

export function parseFrqs(data: unknown): Parsed<FrqFile> {
  const errors: string[] = [];
  if (!isObj(data)) return { value: null, errors: ['The file must be a JSON object.'] };
  const unit = data.unit;
  if (typeof unit !== 'number' || !Number.isInteger(unit) || unit < 1 || unit > 13) errors.push('unit must be a whole number from 1 to 13.');
  if (!Array.isArray(data.frqs)) return { value: null, errors: [...errors, 'frqs must be a list.'] };
  const ids = new Set<string>();
  const text = (at: string, field: string, v: unknown) => {
    if (!nonEmpty(v)) errors.push(`${at} needs a ${field}.`);
    const problem = texEscapeProblem(v);
    if (problem) errors.push(`${at} ${field} ${problem}`);
  };
  data.frqs.forEach((f: unknown, k: number) => {
    const at = `FRQ ${k + 1}`;
    if (!isObj(f)) {
      errors.push(`${at} is not an object.`);
      return;
    }
    if (!nonEmpty(f.id) || !/^[a-z0-9][a-z0-9-]*$/.test(f.id)) errors.push(`${at} needs an id in lowercase-with-dashes.`);
    else if (ids.has(f.id)) errors.push(`${at} repeats the id "${f.id}".`);
    else ids.add(f.id);
    text(at, 'title', f.title);
    text(at, 'setup', f.setup);
    if (!Array.isArray(f.parts) || f.parts.length < 2 || f.parts.length > 8) {
      errors.push(`${at} needs 2 to 8 parts.`);
      return;
    }
    f.parts.forEach((p: unknown, i: number) => {
      const pat = `${at} part ${i + 1}`;
      if (!isObj(p)) {
        errors.push(`${pat} is not an object.`);
        return;
      }
      const label = String.fromCharCode(97 + i);
      if (p.label !== label) errors.push(`${pat} label must be "${label}".`);
      text(pat, 'prompt', p.prompt);
      text(pat, 'solution', p.solution);
      if (!Array.isArray(p.rubric) || p.rubric.length < 1 || p.rubric.length > 6) errors.push(`${pat} needs 1 to 6 rubric lines (1 point each).`);
      else p.rubric.forEach((r: unknown, j: number) => text(`${pat} rubric line ${j + 1}`, 'text', r));
    });
  });
  return errors.length ? { value: null, errors } : { value: { unit: unit as number, frqs: data.frqs as Frq[] }, errors: [] };
}

export function parseFrqText(text: string): Parsed<FrqFile> {
  try {
    return parseFrqs(JSON.parse(text));
  } catch (e) {
    return { value: null, errors: [`Not valid JSON (${(e as Error).message}). In JSON, TeX backslashes are written twice.`] };
  }
}

/** Stable progress id for an FRQ: "frq:<unit>:<id>". */
export const frqProgressId = (unit: number | 'template', id: string) => `frq:${unit}:${id}`;
