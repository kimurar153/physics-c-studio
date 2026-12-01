import { describe, expect, it } from 'vitest';
import { frqPoints, parseFrqs, parseFrqText } from '../src/content/frq';
import { ALL_FRQ_FILES, TEMPLATE_FRQS, UNIT_CONTENT, UNIT_FRQS } from '../src/content/load';
import { contentProblems } from '../src/study/markdown';
import { loadProgress, PROGRESS_KEY, useProgressStore } from '../src/store/progressStore';

/** Free response questions per unit. */
const FRQS_PER_UNIT = 5;

const part = (label: string, rubric = ['1 point for it']) => ({ label, prompt: 'Find x.', solution: 'x = 1.', rubric });
const frq = (id = 'one') => ({ id, title: 'A title', setup: 'A setup.', parts: [part('a'), part('b', ['1 point', '1 point'])] });

describe('FRQ format', () => {
  it('accepts a well formed file and counts a point per rubric line', () => {
    const r = parseFrqs({ unit: 8, frqs: [frq()] });
    expect(r.errors).toEqual([]);
    expect(frqPoints(r.value!.frqs[0])).toBe(3);
  });

  it('rejects missing parts, out of order labels, empty rubrics, repeated ids, and a bad unit', () => {
    expect(parseFrqs({ unit: 14, frqs: [] }).errors).toContain('unit must be a whole number from 1 to 13.');
    expect(parseFrqs({ unit: 8, frqs: [frq(), frq()] }).errors.join()).toMatch(/repeats the id/);
    expect(parseFrqs({ unit: 8, frqs: [{ ...frq(), parts: [part('a')] }] }).errors.join()).toMatch(/2 to 8 parts/);
    expect(parseFrqs({ unit: 8, frqs: [{ ...frq(), parts: [part('a'), part('c')] }] }).errors.join()).toMatch(/label must be "b"/);
    expect(parseFrqs({ unit: 8, frqs: [{ ...frq(), parts: [part('a'), part('b', [])] }] }).errors.join()).toMatch(/rubric lines/);
    expect(parseFrqText('{"unit": 8, "frqs": [').errors[0]).toMatch(/Not valid JSON/);
  });

  it('catches a TeX backslash that JSON turned into a control character', () => {
    const r = parseFrqs({ unit: 8, frqs: [{ ...frq(), setup: '\frac{1}{2}' }] });
    expect(r.errors.join()).toMatch(/control character/);
  });
});

describe('FRQ content files', () => {
  it('every FRQ file, including the template, parses and renders cleanly', () => {
    expect(TEMPLATE_FRQS?.length).toBe(1);
    for (const f of ALL_FRQ_FILES) {
      expect(f.errors, f.path).toEqual([]);
      for (const q of f.value!) {
        const at = `${f.path} ${q.id}`;
        expect(contentProblems(q.setup), `${at} setup`).toEqual([]);
        for (const p of q.parts) {
          expect(contentProblems(p.prompt), `${at} (${p.label}) prompt`).toEqual([]);
          expect(contentProblems(p.solution), `${at} (${p.label}) solution`).toEqual([]);
          p.rubric.forEach((r, k) => expect(contentProblems(r), `${at} (${p.label}) rubric ${k + 1}`).toEqual([]));
        }
      }
    }
  });

  it('a unit with FRQs has exactly 5, and every FRQ file belongs to a written unit', () => {
    for (const [n, frqs] of UNIT_FRQS) {
      expect(UNIT_CONTENT.has(n), `unit ${n}`).toBe(true);
      expect(frqs, `unit ${n}`).toHaveLength(FRQS_PER_UNIT);
    }
  });
});

describe('FRQ progress', () => {
  it('keeps the best self-score', () => {
    const s = () => useProgressStore.getState();
    s().reset();
    s().saveFrq('frq:8:x', 5, 12);
    s().saveFrq('frq:8:x', 3, 12);
    expect(s().frqs['frq:8:x']).toEqual({ best: 5, total: 12 });
    s().saveFrq('frq:8:x', 9, 12);
    expect(s().frqs['frq:8:x']).toEqual({ best: 9, total: 12 });
  });

  it('ignores saved FRQ scores that do not make sense', () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    st.setItem(PROGRESS_KEY, '{"questions":{},"frqs":{"ok":{"best":3,"total":10},"over":{"best":11,"total":10},"neg":{"best":-1,"total":4},"__proto__":{"best":1,"total":2}},"visited":[]}');
    const loaded = loadProgress(st);
    expect(loaded.frqs).toEqual({ ok: { best: 3, total: 10 } });
  });
});
