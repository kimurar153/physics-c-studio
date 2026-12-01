import { describe, expect, it } from 'vitest';
import { ALL_QUESTION_FILES, ALL_UNIT_FILES, TEMPLATE_UNIT, UNIT_CONTENT, UNIT_QUESTIONS } from '../src/content/load';
import {
  parseFrontMatter,
  parseQuestions,
  parseQuestionText,
  parseUnit,
  REQUIRED_SECTIONS,
  splitSections,
} from '../src/content/parse';
import { UNITS } from '../src/content/units';
import { contentProblems } from '../src/study/markdown';

/** 25 original questions per unit (5 when the units were first written, 20 more added later). */
const QUESTIONS_PER_UNIT = 25;

describe('content files (rule from PLANNING.md Testing and verification)', () => {
  it('lists all 13 units in College Board order: Mechanics 1-7, E&M 8-13', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    expect(UNITS.filter((u) => u.course === 'mechanics').map((u) => u.unit)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('every unit file, including the template, has its front matter and required sections', () => {
    expect(ALL_UNIT_FILES.length).toBeGreaterThan(0);
    for (const f of ALL_UNIT_FILES) {
      expect(f.errors, f.path).toEqual([]);
      for (const s of REQUIRED_SECTIONS) expect(f.value!.sections[s].length, `${f.path} ${s}`).toBeGreaterThan(0);
      expect(f.value!.interactives.length, `${f.path} interactive`).toBeGreaterThan(0);
    }
  });

  it('every question has exactly one correct answer and an explanation', () => {
    expect(ALL_QUESTION_FILES.length).toBeGreaterThan(0);
    for (const f of ALL_QUESTION_FILES) {
      expect(f.errors, f.path).toEqual([]);
      for (const q of f.value!) {
        expect(q.explanation.trim().length, `${f.path} ${q.id}`).toBeGreaterThan(0);
        if (q.type === 'mc') expect(q.choices[q.answer], `${f.path} ${q.id}`).toBeTypeOf('string');
        else expect(Number.isFinite(q.answer), `${f.path} ${q.id}`).toBe(true);
      }
    }
  });

  it('all math renders, with no TeX errors, stray dollar signs, raw HTML, or unsafe links', () => {
    for (const f of ALL_UNIT_FILES) {
      for (const s of REQUIRED_SECTIONS) expect(contentProblems(f.value?.sections[s] ?? ''), `${f.path} ${s}`).toEqual([]);
    }
    for (const f of ALL_QUESTION_FILES) {
      for (const q of f.value!) {
        const at = `${f.path} ${q.id}`;
        expect(contentProblems(q.prompt, true), `${at} prompt`).toEqual([]);
        expect(contentProblems(q.explanation), `${at} explanation`).toEqual([]);
        if (q.type !== 'mc') continue;
        q.choices.forEach((c, k) => expect(contentProblems(c, true), `${at} choice ${k + 1}`).toEqual([]));
        Object.values(q.whyWrong ?? {}).forEach((w) => expect(contentProblems(w), `${at} whyWrong`).toEqual([]));
      }
    }
  });

  it('every written unit has a question file with exactly 25 questions, and no question file is orphaned', () => {
    const numbers = new Set([...UNIT_CONTENT.keys(), ...UNIT_QUESTIONS.keys()]);
    for (const n of numbers) {
      expect(UNIT_CONTENT.has(n), `unit ${n} notes`).toBe(true);
      expect(UNIT_QUESTIONS.get(n)?.length, `unit ${n} questions`).toBe(QUESTIONS_PER_UNIT);
    }
  });

  it('Milestone 6: units 8 to 13 are all written, with the interactives PLANNING.md lists', () => {
    const name = (n: number) =>
      UNIT_CONTENT.get(n)?.interactives.map((i) => (i.kind === 'board' ? `board:${i.preset}` : `sim:${i.id}`));
    expect([8, 9, 10, 11, 12, 13].map(name)).toEqual([
      ['sim:field-lines', 'sim:gauss-surface'],
      ['sim:equipotential'],
      ['sim:plate-explorer', 'board:Capacitors in series', 'board:Capacitors in parallel'],
      ['board:Series and parallel', 'board:Two loop (Kirchhoff)', 'board:RC charging', 'board:RC discharge'],
      ['sim:charged-particle', 'sim:wire-field'],
      ['sim:sliding-rod', 'board:RL circuit', 'board:LC oscillation'],
    ]);
    for (const n of [8, 9, 10, 11, 12, 13]) expect(UNIT_QUESTIONS.get(n)?.length, `unit ${n}`).toBe(QUESTIONS_PER_UNIT);
  });

  it('Milestone 7: units 1 to 7 are all written, each with its mechanics interactive', () => {
    const ids = [1, 2, 3, 4, 5, 6, 7].map((n) => UNIT_CONTENT.get(n)?.interactives.map((i) => (i.kind === 'sim' ? i.id : i.preset)));
    expect(ids).toEqual([['projectile'], ['terminal-velocity'], ['energy-curve'], ['collisions'], ['atwood'], ['rolling'], ['oscillator']]);
    for (let n = 1; n <= 7; n++) expect(UNIT_QUESTIONS.get(n)?.length, `unit ${n}`).toBe(QUESTIONS_PER_UNIT);
  });

  it('the right choice is not always in the same places', () => {
    // Across all multiple choice questions, each position is the answer at least once.
    const spots = [...UNIT_QUESTIONS.values()].flat().flatMap((q) => (q.type === 'mc' ? [q.answer] : []));
    expect([...new Set(spots)].sort()).toEqual([0, 1, 2, 3]);
  });

  it('written units match the unit index (title and course), and the template is not listed', () => {
    for (const [n, c] of UNIT_CONTENT) {
      const info = UNITS.find((u) => u.unit === n)!;
      expect([c.title, c.course], `unit ${n}`).toEqual([info.title, info.course]);
    }
    expect(TEMPLATE_UNIT?.title).toMatch(/Template/);
    expect([...UNIT_CONTENT.values()].includes(TEMPLATE_UNIT!)).toBe(false);
  });
});

describe('front matter and sections', () => {
  it('parses numbers, strings, quoted strings, and lists with quoted commas', () => {
    const r = parseFrontMatter('---\nunit: 8\ntitle: "Fields: an intro"\ntopics: [a, b c, "d, e"]\n---\nbody');
    expect(r.value).toEqual({ fields: { unit: 8, title: 'Fields: an intro', topics: ['a', 'b c', 'd, e'] }, body: 'body' });
    expect(parseFrontMatter('---\r\nunit: 3\r\n---\r\nx').value?.fields.unit).toBe(3);
  });

  it('rejects missing, malformed, or repeated front matter', () => {
    expect(parseFrontMatter('## Summary\ntext').errors[0]).toMatch(/front matter/);
    expect(parseFrontMatter('---\nnot a pair\n---\n').errors[0]).toMatch(/key: value/);
    expect(parseFrontMatter('---\nunit: 1\nunit: 2\n---\n').errors[0]).toMatch(/repeats/);
  });

  it('splits sections on ## headings and reports repeats and leading text', () => {
    expect(splitSections('## A\none\n\n## B\ntwo\n### sub\nthree')).toEqual({
      sections: { A: 'one', B: 'two\n### sub\nthree' },
      errors: [],
    });
    expect(Object.keys(splitSections('## A\n```\n## not a heading\n```').sections)).toEqual(['A']);
    expect(splitSections('intro\n## A\nx').errors[0]).toMatch(/before the first/);
    expect(splitSections('## A\nx\n## A\ny').errors[0]).toMatch(/twice/);
  });

  const goodFm = 'unit: 11\ntitle: T\ncourse: em\ntopics: [x]\ninteractive: [board:RC charging, sim:plate-explorer]';
  const goodBody = REQUIRED_SECTIONS.map((s) => `## ${s}\ntext`).join('\n');
  const unit = (fm: string, body = goodBody) => parseUnit(`---\n${fm}\n---\n${body}`);

  it('accepts a unit with several interactives', () => {
    expect(unit(goodFm).errors).toEqual([]);
    expect(unit(goodFm).value?.interactives).toEqual([
      { kind: 'board', preset: 'RC charging' },
      { kind: 'sim', id: 'plate-explorer' },
    ]);
    expect(unit(goodFm.replace(/\[board.*/, 'board:RC charging')).value?.interactives).toHaveLength(1);
  });

  it('reports each problem in a unit file', () => {
    expect(unit(goodFm, goodBody.replace('## Worked example\ntext', '')).errors).toContain('Missing section "## Worked example".');
    expect(unit(goodFm, goodBody.replace('## Summary\ntext', '## Summary\n')).errors).toContain('Section "## Summary" is empty.');
    expect(unit(goodFm, `${goodBody}\n## Extra\nx`).errors).toContain('Unknown section "## Extra".');
    expect(unit(goodFm.replace('RC charging', 'No such preset')).errors[0]).toMatch(/does not exist/);
    expect(unit(goodFm.replace(/\ninteractive.*/, '')).errors[0]).toMatch(/at least one/);
    expect(unit(goodFm.replace('interactive', 'interactve')).errors[0]).toMatch(/Unknown front matter key/);
    expect(unit(goodFm.replace('sim:plate-explorer', 'sim:constructor')).errors[0]).toMatch(/does not exist/);
    expect(unit(goodFm.replace('unit: 11', 'unit: 14')).errors[0]).toMatch(/1 to 13/);
    expect(unit(goodFm.replace('course: em', 'course: chem')).errors[0]).toMatch(/course/);
  });
});

describe('question files', () => {
  const mc = { id: 'a', type: 'mc', prompt: 'p', choices: ['x', 'y', 'z'], answer: 1, explanation: 'e' };
  const num = { id: 'b', type: 'numeric', prompt: 'p', answer: 6, unit: 'V', tolerance: 0.02, explanation: 'e' };
  const errorsOf = (...questions: unknown[]) => parseQuestions({ unit: 11, questions }).errors;

  it('accepts multiple choice and numeric questions', () => {
    expect(errorsOf(mc, num)).toEqual([]);
  });

  it('requires exactly one correct answer', () => {
    for (const answer of [[0, 1], 3, -1, 1.5, undefined]) expect(errorsOf({ ...mc, answer })[0]).toMatch(/exactly one correct answer/);
  });

  it('requires an explanation, a prompt, an id, and distinct choices', () => {
    expect(errorsOf({ ...mc, explanation: ' ' })).toContain('Question 1 needs an explanation.');
    expect(errorsOf({ ...mc, prompt: '' })).toContain('Question 1 needs a prompt.');
    expect(errorsOf({ ...mc, id: '__proto__' })[0]).toMatch(/needs an id/);
    expect(errorsOf({ ...mc, choices: ['x', 'x'] })[0]).toMatch(/identical/);
    expect(errorsOf(mc, mc)[0]).toMatch(/repeats the id/);
  });

  it('checks whyWrong points at wrong choices only', () => {
    expect(errorsOf({ ...mc, whyWrong: { '1': 'but it is right' } })[0]).toMatch(/not a wrong choice/);
    expect(errorsOf({ ...mc, whyWrong: { '0': 'because' } })).toEqual([]);
  });

  it('checks numeric units, tolerance, and zero answers', () => {
    expect(errorsOf({ ...num, unit: 'mV' })[0]).toMatch(/unprefixed SI unit/);
    for (const tolerance of [2, 0, undefined]) expect(errorsOf({ ...num, tolerance })[0]).toMatch(/tolerance/);
    expect(errorsOf({ ...num, answer: 0 })[0]).toMatch(/needs an absTolerance/);
    expect(errorsOf({ ...num, answer: 0, absTolerance: 0 })).toEqual([]);
    expect(errorsOf({ ...num, absTolerance: 1 })[0]).toMatch(/only for an answer of 0/);
  });

  it('catches TeX backslashes that were not doubled in JSON', () => {
    // The file text holds "$2 \times 3$" and "$\frac{1}{2}$": JSON reads \t and \f as control characters.
    const file = (prompt: string, choice: string) =>
      `{"unit": 11, "questions": [{"id": "a", "type": "mc", "prompt": "${prompt}", "choices": ["${choice}", "b"], "answer": 1, "explanation": "e"}]}`;
    const errors = parseQuestionText(file(String.raw`$2 \times 3$`, String.raw`$\frac{1}{2}$`)).errors;
    expect(errors.some((e) => /prompt contains a control character from \\t/.test(e))).toBe(true);
    expect(errors.some((e) => /choice 1 contains a control character from \\f/.test(e))).toBe(true);
    // \sigma is not a JSON escape at all: reported, not thrown.
    expect(parseQuestionText(file(String.raw`$\sigma$`, 'a')).errors[0]).toMatch(/Not valid JSON/);
    expect(parseQuestionText(file(String.raw`$2 \\times 3$`, 'a')).errors).toEqual([]);
  });
});
