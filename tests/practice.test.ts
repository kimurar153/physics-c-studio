import { describe, expect, it } from 'vitest';
import { UNIT_QUESTIONS } from '../src/content/load';
import type { Question } from '../src/content/parse';
import { accuracyByUnit, buildQuiz, fmtRate, missedQuestions, questionPool, quizScore, recordFirst, seededRandom } from '../src/study/practice';

const q = (id: string): Question => ({ id, type: 'numeric', prompt: 'p', answer: 1, unit: '', tolerance: 0.01, explanation: 'e' }) as Question;
const small = new Map<number, Question[]>([
  [2, [q('a'), q('b')]],
  [1, [q('a'), q('b'), q('c')]],
]);

describe('question pool', () => {
  it('lists every question in unit order with progress ids and page numbers', () => {
    expect(questionPool(small).map((p) => [p.pid, p.number])).toEqual([
      ['1:a', 1], ['1:b', 2], ['1:c', 3], ['2:a', 1], ['2:b', 2],
    ]);
  });

  it('holds all 13 units and 325 questions, with no template', () => {
    const pool = questionPool(UNIT_QUESTIONS);
    expect(pool).toHaveLength(325);
    expect(new Set(pool.map((p) => p.pid)).size).toBe(325);
    expect(new Set(pool.map((p) => p.unit)).size).toBe(13);
    expect(pool.some((p) => p.pid.startsWith('template'))).toBe(false);
  });
});

describe('mixed quizzes', () => {
  const pool = questionPool(UNIT_QUESTIONS);

  it('are the same for the same seed and different for another', () => {
    const a = buildQuiz(pool, [8, 9, 10], 10, 42).map((p) => p.pid);
    expect(buildQuiz(pool, [8, 9, 10], 10, 42).map((p) => p.pid)).toEqual(a);
    expect(buildQuiz(pool, [8, 9, 10], 10, 43).map((p) => p.pid)).not.toEqual(a);
  });

  it('use only the chosen units, never repeat a question, and stop when the units run out', () => {
    const quiz = buildQuiz(pool, [1, 7], 60, 7);
    expect(quiz).toHaveLength(50);
    expect(new Set(quiz.map((p) => p.pid)).size).toBe(50);
    expect(quiz.every((p) => p.unit === 1 || p.unit === 7)).toBe(true);
    expect(buildQuiz(pool, [], 5, 1)).toEqual([]);
  });

  it('share the questions out evenly between units', () => {
    // Six units, 12 questions: two from each.
    const quiz = buildQuiz(pool, [8, 9, 10, 11, 12, 13], 12, 99);
    for (const u of [8, 9, 10, 11, 12, 13]) expect(quiz.filter((p) => p.unit === u)).toHaveLength(2);
  });

  it('put questions not solved yet first', () => {
    // Unit 8 with all but 2 of its questions solved: a 2-question quiz holds exactly the 2 unsolved ones.
    const unit8 = pool.filter((p) => p.unit === 8).map((p) => p.pid);
    const solved = new Set(unit8.slice(0, unit8.length - 2));
    for (const seed of [1, 2, 3, 4, 5]) {
      expect(new Set(buildQuiz(pool, [8], 2, seed, solved).map((p) => p.pid))).toEqual(new Set(unit8.slice(-2)));
    }
  });

  it('keep the first answer: a wrong answer then a right one scores as missed', () => {
    const items = questionPool(small).slice(0, 3);
    let first = recordFirst({}, '1:a', false);
    first = recordFirst(first, '1:a', true);
    first = recordFirst(first, '1:b', true);
    expect(first).toEqual({ '1:a': false, '1:b': true });
    const s = quizScore(items, first);
    expect([s.right, s.answered, s.missed.map((m) => m.pid)]).toEqual([1, 2, ['1:a']]);
  });

  it('the seeded generator stays between 0 and 1', () => {
    const r = seededRandom(5);
    for (let k = 0; k < 1000; k++) {
      const x = r();
      expect(x >= 0 && x < 1).toBe(true);
    }
  });
});

describe('missed questions and accuracy', () => {
  const pool = questionPool(small);
  const progress = {
    '1:a': { attempts: 1, solved: true, firstTry: true },
    '1:b': { attempts: 3, solved: true, firstTry: false },
    '1:c': { attempts: 2, solved: false, firstTry: false },
    '2:a': { attempts: 1, solved: false, firstTry: false },
    'template:x': { attempts: 1, solved: false, firstTry: false },
  };

  it('missed: wrong at least once, unsolved first, template left out', () => {
    expect(missedQuestions(pool, progress).map((m) => [m.pid, m.solved])).toEqual([
      ['1:c', false], ['2:a', false], ['1:b', true],
    ]);
  });

  it('accuracy is right on the first try out of questions tried', () => {
    // Unit 1: tried 3, first try 1, so 33%. Unit 2: tried 1 of 2, first try 0, so 0%.
    // Overall: 1 of 4 tried, 25%.
    const { units, overall } = accuracyByUnit(pool, progress);
    expect(units.get(1)).toEqual({ attempted: 3, firstTry: 1, solved: 2, total: 3, rate: 1 / 3 });
    expect(units.get(2)).toEqual({ attempted: 1, firstTry: 0, solved: 0, total: 2, rate: 0 });
    expect(overall).toMatchObject({ attempted: 4, firstTry: 1, total: 5, rate: 0.25 });
    expect([fmtRate(1 / 3), fmtRate(null), fmtRate(1)]).toEqual(['33%', '—', '100%']);
    expect(accuracyByUnit(pool, {}).overall.rate).toBeNull();
  });
});
