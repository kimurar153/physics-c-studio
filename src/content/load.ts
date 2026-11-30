// Loads every unit and question file at build time. No React here.
//
// Files named `_something` are format references (templates). They are checked by the content
// test but not shown in the unit list. The template preview page loads them on purpose.
// Question files are read as text, so one file with invalid JSON is reported by name instead of
// breaking the build for every unit.

import { parseQuestionText, parseUnit, type Question, type UnitContent } from './parse';

const unitFiles = import.meta.glob('./units/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const questionFiles = import.meta.glob('./questions/*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export interface ContentFile<T> {
  path: string;
  /** Unit number from the file name, or null for a template or a badly named file. */
  unit: number | null;
  template: boolean;
  value: T | null;
  errors: string[];
}

function loadFile<P extends { unit: number }, T>(
  path: string,
  parsed: { value: P | null; errors: string[] },
  ext: string,
  pick: (p: P) => T,
): ContentFile<T> {
  const errors = [...parsed.errors];
  const template = /\/_[^/]*$/.test(path);
  const m = path.match(/\/unit(\d{2})\.(md|json)$/);
  const unit = m ? Number(m[1]) : null;
  if (!template && unit === null) errors.push(`File name must be unitNN.${ext}, such as unit08.${ext}.`);
  if (unit !== null && parsed.value && parsed.value.unit !== unit) errors.push(`File name says unit ${unit} but the file says ${parsed.value.unit}.`);
  return { path, unit, template, value: errors.length || !parsed.value ? null : pick(parsed.value), errors };
}

export const ALL_UNIT_FILES: ContentFile<UnitContent>[] = Object.entries(unitFiles).map(([path, text]) =>
  loadFile(path, parseUnit(text), 'md', (u) => u),
);
export const ALL_QUESTION_FILES: ContentFile<Question[]>[] = Object.entries(questionFiles).map(([path, text]) =>
  loadFile(path, parseQuestionText(text), 'json', (f) => f.questions),
);

const byUnit = <T,>(files: ContentFile<T>[]): Map<number, T> => {
  const m = new Map<number, T>();
  for (const f of files) if (!f.template && f.unit !== null && f.value) m.set(f.unit, f.value);
  return m;
};

/** Unit notes that exist and parsed cleanly, by unit number. */
export const UNIT_CONTENT = byUnit(ALL_UNIT_FILES);
/** Practice questions by unit number. */
export const UNIT_QUESTIONS = byUnit(ALL_QUESTION_FILES);

/** The format reference files, for the template preview page. */
export const TEMPLATE_UNIT = ALL_UNIT_FILES.find((f) => f.template)?.value ?? null;
export const TEMPLATE_QUESTIONS = ALL_QUESTION_FILES.find((f) => f.template)?.value ?? null;

/** Stable id for progress: unit number plus the question's own id. Template ids start "template:". */
export const progressId = (unit: number | 'template', questionId: string) => `${unit}:${questionId}`;
