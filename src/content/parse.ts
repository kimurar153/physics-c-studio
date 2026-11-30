// Parse and check unit notes (Markdown with front matter) and question files (JSON).
// No React here, so the content test can run it in Node.
//
// Unit file format (see src/content/units/_template.md):
//
//   ---
//   unit: 11
//   title: Electric Circuits
//   course: em
//   topics: [Current, Resistivity, "Kirchhoff's rules"]
//   interactive: [board:RC charging, sim:plate-explorer]
//   ---
//   ## Summary
//   ## Key equations
//   ## Worked example
//   ## Try it
//   ## Common mistakes
//
// Front matter is a small YAML subset: one `key: value` per line, values are numbers, plain
// strings, or inline lists. Quote a list item that contains a comma. Unknown keys are errors, so
// a typo cannot be ignored silently.

import { PRESETS } from '../sim/presets';
import { isSimId, type SimId } from '../sims/ids';

export const REQUIRED_SECTIONS = ['Summary', 'Key equations', 'Worked example', 'Try it', 'Common mistakes'] as const;
export type SectionName = (typeof REQUIRED_SECTIONS)[number];

export type Interactive = { kind: 'board'; preset: string } | { kind: 'sim'; id: SimId };

export interface UnitContent {
  unit: number;
  title: string;
  course: 'mechanics' | 'em';
  topics: string[];
  /** At least one. A unit may pair a sim with several board presets. */
  interactives: Interactive[];
  sections: Record<SectionName, string>;
}

export type FrontValue = string | number | string[];

export interface Parsed<T> {
  value: T | null;
  errors: string[];
}

const KNOWN_KEYS = ['unit', 'title', 'course', 'topics', 'interactive'];

const unquote = (s: string) => s.replace(/^(["'])(.*)\1$/, '$2');

/** Split an inline list on commas, keeping commas inside double quotes. */
function splitList(inner: string): string[] {
  const items = inner.match(/\s*"[^"]*"\s*|[^,]+/g) ?? [];
  return items.map((s) => unquote(s.trim())).filter(Boolean);
}

/** Split "---\n...\n---\nbody" into front matter fields and the body. */
export function parseFrontMatter(text: string): Parsed<{ fields: Record<string, FrontValue>; body: string }> {
  const src = text.replace(/\r\n/g, '\n');
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { value: null, errors: ['The file must start with front matter between --- lines.'] };
  const fields = new Map<string, FrontValue>();
  const errors: string[] = [];
  m[1].split('\n').forEach((line, k) => {
    if (!line.trim() || line.trim().startsWith('#')) return;
    const kv = line.match(/^([A-Za-z]\w*):\s*(.*)$/);
    if (!kv) {
      errors.push(`Front matter line ${k + 1} is not "key: value".`);
      return;
    }
    const [, key, rest] = kv;
    if (fields.has(key)) errors.push(`Front matter repeats "${key}".`);
    const raw = rest.trim();
    if (raw.startsWith('[') && raw.endsWith(']')) fields.set(key, splitList(raw.slice(1, -1)));
    else if (/^-?\d+(\.\d+)?$/.test(raw)) fields.set(key, Number(raw));
    else fields.set(key, unquote(raw));
  });
  return { value: errors.length ? null : { fields: Object.fromEntries(fields), body: m[2] }, errors };
}

/** Split a Markdown body into its `## ` sections, reporting repeats and text before the first. */
export function splitSections(body: string): { sections: Record<string, string>; errors: string[] } {
  const sections = new Map<string, string>();
  const errors: string[] = [];
  let current: string | null = null;
  let lines: string[] = [];
  const flush = () => {
    const text = lines.join('\n').trim();
    if (current === null) {
      if (text) errors.push('There is text before the first "## " heading.');
    } else if (sections.has(current)) errors.push(`Section "## ${current}" appears twice.`);
    else sections.set(current, text);
    lines = [];
  };
  let fenced = false;
  for (const line of body.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const h = fenced ? null : line.match(/^##\s+(.+?)\s*$/);
    if (h) {
      flush();
      current = h[1];
    } else lines.push(line);
  }
  flush();
  return { sections: Object.fromEntries(sections), errors };
}

function parseInteractives(v: FrontValue | undefined, errors: string[]): Interactive[] {
  const items = v === undefined || v === '' ? [] : Array.isArray(v) ? v : [String(v)];
  if (items.length === 0) errors.push('interactive needs at least one "board:<preset>" or "sim:<id>".');
  if (new Set(items).size !== items.length) errors.push('interactive repeats an item.');
  const out: Interactive[] = [];
  for (const item of items) {
    const m = item.match(/^(board|sim):\s*(.+)$/);
    if (!m) errors.push(`interactive "${item}" must be "board:<preset>" or "sim:<id>".`);
    else if (m[1] === 'board') {
      if (!PRESETS.some((p) => p.name === m[2])) errors.push(`interactive board preset "${m[2]}" does not exist.`);
      out.push({ kind: 'board', preset: m[2] });
    } else {
      if (isSimId(m[2])) out.push({ kind: 'sim', id: m[2] });
      else errors.push(`interactive sim "${m[2]}" does not exist (see src/sims/ids.ts).`);
    }
  }
  return out;
}

export function parseUnit(text: string): Parsed<UnitContent> {
  const fm = parseFrontMatter(text);
  if (!fm.value) return { value: null, errors: fm.errors };
  const { fields, body } = fm.value;
  const errors: string[] = [];
  for (const key of Object.keys(fields)) if (!KNOWN_KEYS.includes(key)) errors.push(`Unknown front matter key "${key}".`);
  const { unit, title, course, topics } = fields;
  if (typeof unit !== 'number' || !Number.isInteger(unit) || unit < 1 || unit > 13) errors.push('unit must be a whole number from 1 to 13.');
  if (typeof title !== 'string' || !title) errors.push('title is required.');
  if (course !== 'mechanics' && course !== 'em') errors.push('course must be "mechanics" or "em".');
  if (!Array.isArray(topics) || topics.length === 0) errors.push('topics must be a non-empty list like [a, b].');
  else if (new Set(topics).size !== topics.length) errors.push('topics repeats an item.');
  const interactives = parseInteractives(fields.interactive, errors);
  const split = splitSections(body);
  errors.push(...split.errors);
  for (const s of REQUIRED_SECTIONS) {
    if (!(s in split.sections)) errors.push(`Missing section "## ${s}".`);
    else if (!split.sections[s]) errors.push(`Section "## ${s}" is empty.`);
  }
  for (const s of Object.keys(split.sections)) {
    if (!(REQUIRED_SECTIONS as readonly string[]).includes(s)) errors.push(`Unknown section "## ${s}".`);
  }
  if (errors.length) return { value: null, errors };
  return {
    value: {
      unit: unit as number,
      title: title as string,
      course: course as 'mechanics' | 'em',
      topics: topics as string[],
      interactives,
      sections: Object.fromEntries(REQUIRED_SECTIONS.map((s) => [s, split.sections[s]])) as Record<SectionName, string>,
    },
    errors: [],
  };
}

// ---------------------------------------------------------------- questions

export interface ChoiceQuestion {
  id: string;
  type: 'mc';
  prompt: string;
  choices: string[];
  /** Index of the single correct choice. */
  answer: number;
  explanation: string;
  /** Why a tempting wrong choice is wrong, keyed by choice index. */
  whyWrong?: Record<string, string>;
}

export interface NumericQuestion {
  id: string;
  type: 'numeric';
  prompt: string;
  answer: number;
  /** Unprefixed SI unit from ANSWER_UNITS, or "" for a pure number. */
  unit: string;
  /** Accepted relative error, such as 0.02 for 2%. Not used when the answer is 0. */
  tolerance: number;
  /** Required when the answer is 0, where a relative error means nothing. 0 means exactly 0. */
  absTolerance?: number;
  explanation: string;
}

export type Question = ChoiceQuestion | NumericQuestion;

export interface QuestionFile {
  unit: number;
  questions: Question[];
}

/** Units a numeric answer may use. No prefixes: students type those ("4.7 mV"). */
export const ANSWER_UNITS = [
  '', 'm', 's', 'kg', 'A', 'V', 'Ω', 'F', 'H', 'C', 'N', 'J', 'W', 'T', 'Wb', 'Hz', 'rad',
  'm/s', 'm/s²', 'm²', 'm³', 'rad/s', 'rad/s²', 'N·m', 'N·s', 'N/m', 'kg·m/s', 'kg·m²', 'kg·m²/s',
  'N/C', 'V/m', 'N·m²/C', 'C/m', 'C/m²', 'C/m³', 'V/s', 'A/s', 'A/m²', 'J/m³', 'Ω·m', 'T·m', 'C²/N·m²',
  'kg/s', 'N·s/m', 'kg/m', 'kg/m³', 'T·m/A', 'A·m²', 'T/s', 'T·m²', 'V·s', 'Wb/s', '1/s', 'J/s', 'J/C', 'F/m', 'A/m', 'eV', '°',
];

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const nonEmpty = (x: unknown): x is string => typeof x === 'string' && x.trim().length > 0;

/**
 * In JSON a single backslash starts an escape, so TeX like \times, \tau, \frac, \beta, \rho,
 * \nu, or \nabla silently becomes a control character. Question text never contains one on
 * purpose, so finding one means a missed "\\". (Other single backslashes, such as \sigma, are
 * invalid JSON and fail to parse at all.)
 */
export function texEscapeProblem(text: unknown): string | null {
  if (typeof text !== 'string') return null;
  const names: Record<string, string> = {
    '\t': '\\t (as in \\times or \\tau)',
    '\f': '\\f (as in \\frac)',
    '\b': '\\b (as in \\beta)',
    '\r': '\\r (as in \\rho)',
    '\n': '\\n (as in \\nu or \\nabla)',
  };
  const found = [...text].find((c) => c in names);
  if (found === undefined) return null;
  return `contains a control character from ${names[found]}. In JSON, write TeX backslashes twice: "\\\\times".`;
}

export function parseQuestions(data: unknown): Parsed<QuestionFile> {
  const errors: string[] = [];
  if (!isObj(data)) return { value: null, errors: ['The file must be a JSON object.'] };
  const unit = data.unit;
  if (typeof unit !== 'number' || !Number.isInteger(unit) || unit < 1 || unit > 13) errors.push('unit must be a whole number from 1 to 13.');
  if (!Array.isArray(data.questions)) return { value: null, errors: [...errors, 'questions must be a list.'] };
  const ids = new Set<string>();
  const questions: Question[] = [];
  data.questions.forEach((q: unknown, k: number) => {
    const at = `Question ${k + 1}`;
    if (!isObj(q)) {
      errors.push(`${at} is not an object.`);
      return;
    }
    if (!nonEmpty(q.id) || !/^[a-z0-9][a-z0-9-]*$/.test(q.id)) errors.push(`${at} needs an id in lowercase-with-dashes.`);
    else if (ids.has(q.id)) errors.push(`${at} repeats the id "${q.id}".`);
    else ids.add(q.id);
    if (!nonEmpty(q.prompt)) errors.push(`${at} needs a prompt.`);
    if (!nonEmpty(q.explanation)) errors.push(`${at} needs an explanation.`);
    const texts: [string, unknown][] = [
      ['prompt', q.prompt],
      ['explanation', q.explanation],
      ...(Array.isArray(q.choices) ? q.choices.map((c, i): [string, unknown] => [`choice ${i + 1}`, c]) : []),
      ...(isObj(q.whyWrong) ? Object.entries(q.whyWrong).map(([i, v]): [string, unknown] => [`whyWrong ${i}`, v]) : []),
    ];
    for (const [field, text] of texts) {
      const problem = texEscapeProblem(text);
      if (problem) errors.push(`${at} ${field} ${problem}`);
    }
    if (q.type === 'mc') {
      const choices = Array.isArray(q.choices) ? q.choices : [];
      if (choices.length < 2 || choices.length > 6 || !choices.every(nonEmpty)) errors.push(`${at} needs 2 to 6 non-empty choices.`);
      else if (new Set(choices.map((c: string) => c.trim())).size !== choices.length) errors.push(`${at} has two identical choices.`);
      // "One correct answer": a single index, not a list.
      const answer = q.answer;
      if (typeof answer !== 'number' || !Number.isInteger(answer) || answer < 0 || answer >= choices.length) {
        errors.push(`${at} needs exactly one correct answer: an index into its choices.`);
      }
      if (q.whyWrong !== undefined && !isObj(q.whyWrong)) errors.push(`${at} whyWrong must map choice indexes to text.`);
      else if (isObj(q.whyWrong)) {
        for (const [key, text] of Object.entries(q.whyWrong)) {
          const idx = /^\d+$/.test(key) ? Number(key) : -1;
          if (idx < 0 || idx >= choices.length || idx === answer) errors.push(`${at} whyWrong key "${key}" is not a wrong choice.`);
          if (!nonEmpty(text)) errors.push(`${at} whyWrong "${key}" is empty.`);
        }
      }
    } else if (q.type === 'numeric') {
      if (typeof q.answer !== 'number' || !Number.isFinite(q.answer)) errors.push(`${at} needs a numeric answer.`);
      if (typeof q.unit !== 'string' || !ANSWER_UNITS.includes(q.unit)) {
        errors.push(`${at} unit must be an unprefixed SI unit from ANSWER_UNITS in parse.ts (or "" for none).`);
      }
      if (typeof q.tolerance !== 'number' || !(q.tolerance > 0 && q.tolerance <= 0.1)) {
        errors.push(`${at} needs a tolerance between 0 and 0.1 (a fraction, such as 0.02 for 2%).`);
      }
      const abs = q.absTolerance;
      if (q.answer === 0 && (typeof abs !== 'number' || !(abs >= 0))) {
        errors.push(`${at} has answer 0, so it needs an absTolerance in ${String(q.unit) || 'plain'} units (0 means exactly 0).`);
      }
      if (q.answer !== 0 && abs !== undefined) errors.push(`${at} absTolerance is only for an answer of 0.`);
    } else {
      errors.push(`${at} type must be "mc" or "numeric".`);
    }
    questions.push(q as unknown as Question);
  });
  return errors.length ? { value: null, errors } : { value: { unit: unit as number, questions }, errors: [] };
}

/** Parse a question file's text. Invalid JSON is reported, not thrown, so one bad file stays local. */
export function parseQuestionText(text: string): Parsed<QuestionFile> {
  try {
    return parseQuestions(JSON.parse(text));
  } catch (e) {
    return { value: null, errors: [`Not valid JSON (${(e as Error).message}). In JSON, TeX backslashes are written twice.`] };
  }
}
