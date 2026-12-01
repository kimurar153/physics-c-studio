// Study content for the app, loaded one unit at a time. No React here.
//
// Each unit's notes, questions, and FRQs are separate chunks, fetched when a page needs them, so a
// unit page downloads only its own unit. Pages that need every question (the dashboard, quizzes,
// the review list) load all units' question files in parallel. load.ts reads everything at once
// for the tests; the app does not import it.

import { parseFrqText, type Frq } from './frq';
import { parseQuestionText, parseUnit, type Question, type UnitContent } from './parse';

type Loader = () => Promise<string>;
const notes = import.meta.glob('./units/unit*.md', { query: '?raw', import: 'default' }) as Record<string, Loader>;
const questions = import.meta.glob('./questions/unit*.json', { query: '?raw', import: 'default' }) as Record<string, Loader>;
const frqs = import.meta.glob('./frq/unit*.json', { query: '?raw', import: 'default' }) as Record<string, Loader>;

const file = (dir: string, n: number, ext: string) => `./${dir}/unit${String(n).padStart(2, '0')}.${ext}`;

export interface UnitBundle {
  content: UnitContent;
  questions: Question[];
  frqs: Frq[];
}

const units = new Map<number, Promise<UnitBundle | null>>();
const questionSets = new Map<number, Promise<Question[]>>();

/** One unit's questions, or [] if it has none (or the file does not parse). */
function loadQuestions(n: number): Promise<Question[]> {
  let p = questionSets.get(n);
  if (!p) {
    const load = questions[file('questions', n, 'json')];
    p = load ? load().then((t) => parseQuestionText(t).value?.questions ?? []) : Promise.resolve([]);
    questionSets.set(n, p);
  }
  return p;
}

/** Everything on one unit's page, or null if the unit is not written yet. */
export function loadUnit(n: number): Promise<UnitBundle | null> {
  let p = units.get(n);
  if (!p) {
    const loadNotes = notes[file('units', n, 'md')];
    const loadFrqs = frqs[file('frq', n, 'json')];
    p = loadNotes
      ? Promise.all([loadNotes(), loadQuestions(n), loadFrqs ? loadFrqs() : Promise.resolve(null)]).then(([md, qs, fq]) => {
          const content = parseUnit(md).value;
          if (!content) return null;
          return { content, questions: qs, frqs: fq ? (parseFrqText(fq).value?.frqs ?? []) : [] };
        })
      : Promise.resolve(null);
    units.set(n, p);
  }
  return p;
}

/** Every unit's questions, by unit number. */
export async function loadAllQuestions(): Promise<Map<number, Question[]>> {
  const numbers = Object.keys(questions)
    .map((k) => Number(k.match(/unit(\d{2})\.json$/)![1]))
    .sort((a, b) => a - b);
  const sets = await Promise.all(numbers.map(loadQuestions));
  return new Map(numbers.map((n, k) => [n, sets[k]]));
}
