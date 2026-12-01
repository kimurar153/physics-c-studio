import { beforeEach, describe, expect, it } from 'vitest';
import { contentProblems, renderInline, renderMarkdown } from '../src/study/markdown';
import { gradeAnswer, readAnswer } from '../src/study/grade';
import type { ChoiceQuestion, NumericQuestion } from '../src/content/parse';
import { loadProgress, PROGRESS_KEY, saveProgress, unitScore, useProgressStore } from '../src/store/progressStore';
import type { StorageLike } from '../src/board/autosave';

/** TeX sources KaTeX actually rendered, in order. */
const tex = (html: string) =>
  [...html.matchAll(/<annotation encoding="application\/x-tex">([\s\S]*?)<\/annotation>/g)].map((m) => m[1]);

describe('Markdown with KaTeX', () => {
  it('renders inline and block math', () => {
    const html = renderMarkdown(String.raw`Ohm: $V = IR$.

$$
\tau = RC
$$`);
    expect(tex(html)).toEqual(['V = IR', String.raw`\tau = RC`]);
    expect(html).toContain('katex-display');
  });

  it('display math never swallows the text after it', () => {
    // Cases found in review: punctuation or a trailing space after the closing $$, and $$ mid sentence.
    const punct = renderMarkdown('$$a=1$$.\n\nMiddle $x$ text.\n\n$$b=2$$');
    expect(tex(punct)).toEqual(['a=1.', 'x', 'b=2']);
    expect(punct).toContain('Middle');
    expect(tex(renderMarkdown('$$\na=1\n$$ \n\nMiddle.\n\n$$\nb=2\n$$'))).toEqual(['a=1', 'b=2']);
    expect(tex(renderMarkdown('so $$E=mc^2$$ and then $$b$$ ends.'))).toEqual(['E=mc^2', 'b']);
    expect(tex(renderInline('Find $$x=1$$ now'))).toEqual(['x=1']);
    // An unclosed $$ cannot reach past a blank line.
    expect(renderMarkdown('$$a=1\n\nNext paragraph.\n\n$$b$$')).toContain('<p>Next paragraph.</p>');
  });

  it('inline math may wrap across a line, and dollar amounts stay text', () => {
    expect(tex(renderInline('the force is $F =\nma$ and energy is $E$ here.'))).toEqual(['F = ma', 'E']);
    expect(tex(renderInline('It costs $5 and $6.'))).toEqual([]);
    expect(tex(renderInline(String.raw`Pay \$5 for $x$.`))).toEqual(['x']);
    expect(tex(renderInline('$v_0$ and $v_1$, then $a$.'))).toEqual(['v_0', 'v_1', 'a']);
  });

  it('shows a TeX typo instead of throwing', () => {
    expect(renderInline(String.raw`$\frac{1}{$`)).toBeTypeOf('string');
  });

  it('escapes raw HTML and only links to https', () => {
    const html = renderMarkdown('<script>alert(1)</script>\n\n[AP](https://apcentral.collegeboard.org/) [x](javascript:alert(1))');
    expect(html).not.toContain('<script>');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain('javascript:');
  });

  it('contentProblems finds what a student would see broken', () => {
    expect(contentProblems('Fine: $V = IR$, \\$5, `$x`.\n\n$$a$$.')).toEqual([]);
    expect(contentProblems(String.raw`$\frac{1}$`)[0]).toMatch(/TeX error/);
    expect(contentProblems(String.raw`$\notacommand$`)[0]).toMatch(/TeX error/);
    expect(contentProblems(String.raw`$\href{https://x.org}{y}$`)[0]).toMatch(/not allowed/);
    expect(contentProblems('Text.\n\n    $$a$$')[0]).toMatch(/code block/);
    expect(contentProblems('Lost $V = IR here.')[0]).toMatch(/Stray \$/);
    expect(contentProblems('Prompt $x', true)[0]).toMatch(/Stray \$/);
    expect(contentProblems('[board](/board)')[0]).toMatch(/https/);
    expect(contentProblems('<b>hi</b>')[0]).toMatch(/Raw HTML/);
  });
});

describe('grading', () => {
  const mc: ChoiceQuestion = {
    id: 'q', type: 'mc', prompt: 'p', choices: ['a', 'b', 'c'], answer: 2, explanation: 'e', whyWrong: { '0': 'because a' },
  };
  // Hand calc: 9 V across 1k + 2k, V(R2) = 9 * 2/3 = 6 V; tolerance 2%, so 5.88 to 6.12 is accepted.
  const num: NumericQuestion = { id: 'n', type: 'numeric', prompt: 'p', answer: 6, unit: 'V', tolerance: 0.02, explanation: 'e' };
  const status = (q: NumericQuestion, text: string) => gradeAnswer(q, { kind: 'number', text }).status;

  it('grades multiple choice and shows why a wrong choice is wrong', () => {
    expect(gradeAnswer(mc, { kind: 'choice', index: 2 }).status).toBe('correct');
    expect(gradeAnswer(mc, { kind: 'choice', index: 0 })).toEqual({ status: 'wrong', feedback: 'Not quite.', whyWrong: 'because a' });
    expect(gradeAnswer(mc, { kind: 'choice', index: 1 }).whyWrong).toBeUndefined();
    expect(gradeAnswer(mc, { kind: 'choice', index: null }).status).toBe('invalid');
  });

  it('grades numbers within tolerance, including exactly at the edge', () => {
    for (const t of ['6', '6.1 V', '6000mV', '0.006 kV', '6.12', '5.88']) expect(status(num, t), t).toBe('correct');
    for (const t of ['6.13', '5.87', '6 MV', '6 mV']) expect(status(num, t), t).toBe('wrong');
    expect(gradeAnswer(num, { kind: 'number', text: '−6' }).feedback).toBe('Right size, wrong sign.');
    for (const t of ['six', '', '6 A']) expect(status(num, t), t).toBe('invalid');
  });

  it('a zero answer uses its own absolute tolerance, never the relative one', () => {
    // Field inside a conductor is exactly 0: 0.01 T must not pass because tolerance is 0.02.
    const zero: NumericQuestion = { ...num, answer: 0, unit: 'T', absTolerance: 0 };
    expect(status(zero, '0')).toBe('correct');
    expect(status(zero, '0.01')).toBe('wrong');
    expect(status(zero, '2e-5')).toBe('wrong');
    expect(status({ ...zero, absTolerance: 1e-6 }, '5e-7')).toBe('correct');
  });

  it('reads the ways students type numbers and units', () => {
    const near = (text: string, unit: string, want: number) =>
      expect(Math.abs(readAnswer(text, unit) - want), `${text} in ${unit}`).toBeLessThanOrEqual(1e-9 * Math.abs(want));
    near('3x10^-6', 'F', 3e-6);
    near('3 × 10^-6 F', 'F', 3e-6);
    near('2 uF', 'F', 2e-6);
    near('2 μF', 'F', 2e-6);
    near('3 mA', 'A', 3e-3);
    near('250m', 'A', 0.25);
    near('250m', 'm', 250); // metres, not milli
    near('7000mm', 'm', 7);
    near('7 cm', 'm', 0.07);
    near('500 g', 'kg', 0.5);
    near('2 kg', 'kg', 2);
    near('9.8 m/s^2', 'm/s²', 9.8);
    near('5 N*m', 'N·m', 5);
    near('4.7 kohm', 'Ω', 4700);
    near('5.', 'V', 5);
    near('5 Nm', 'N·m', 5);
    near('3 kg m/s', 'kg·m/s', 3);
    near('8.85x10^-12 C^2/(N*m^2)', 'C²/N·m²', 8.85e-12);
    near('3·10^5', 'V', 3e5);
    near('3x10⁻⁶', 'F', 3e-6);
    near('2x10-3', 'V', 2e-3);
    expect(readAnswer('2 cm²', 'm²')).toBeNaN(); // a prefix there would be squared
    expect(readAnswer('5 µC²/N·m²', 'C²/N·m²')).toBeNaN();
    expect(readAnswer('5 G', 'T')).toBeNaN(); // gauss, not giga
    expect(readAnswer('3 constructor', '')).toBeNaN();
  });

  it('never misreads a product as scientific notation', () => {
    // Case found in review: 6x100 was read as 6, so an answer of 600 was marked correct.
    for (const t of ['5*1000', '6x100', '3x105', '6 x 10']) expect(readAnswer(t, 'V'), t).toBeNaN();
    expect(status(num, '6x100')).toBe('invalid');
  });
});

describe('progress', () => {
  class Fake implements StorageLike {
    data = new Map<string, string>();
    getItem = (k: string) => this.data.get(k) ?? null;
    setItem = (k: string, v: string) => void this.data.set(k, v);
  }
  const empty = { questions: {}, frqs: {}, visited: [] };

  beforeEach(() => useProgressStore.getState().reset());

  it('counts attempts, solved, and first-try correct', () => {
    const s = () => useProgressStore.getState();
    s().record('11:q1', false);
    s().record('11:q1', true);
    s().record('11:q2', true);
    expect(s().questions['11:q1']).toEqual({ attempts: 2, solved: true, firstTry: false });
    expect(s().questions['11:q2']).toEqual({ attempts: 1, solved: true, firstTry: true });
    expect(unitScore(s().questions, ['11:q1', '11:q2', '11:q3'])).toEqual({ solved: 2, total: 3 });
    s().visit(11);
    s().visit(11);
    expect(s().visited).toEqual([11]);
  });

  it('saves and restores, and ignores bad or hostile data', () => {
    const st = new Fake();
    const data = { questions: { '8:a': { attempts: 3, solved: true, firstTry: false } }, frqs: { 'frq:8:x': { best: 7, total: 12 } }, visited: [8] };
    expect(saveProgress(st, data)).toBe(true);
    expect(loadProgress(st)).toEqual(data);
    st.setItem(PROGRESS_KEY, '{not json');
    expect(loadProgress(st)).toEqual(empty);
    // Raw text, because __proto__ in an object literal sets the prototype instead of a key.
    const ok = '{"attempts":1,"solved":false,"firstTry":false}';
    st.setItem(PROGRESS_KEY, `{"questions":{"ok":${ok},"bad":{"attempts":-1,"solved":1},"__proto__":${ok}},"visited":[3,3,99,"x"]}`);
    const loaded = loadProgress(st);
    expect(Object.keys(loaded.questions)).toEqual(['ok']);
    expect(Object.getPrototypeOf(loaded.questions)).toBe(Object.prototype);
    expect(loaded.visited).toEqual([3]);
  });

  it('never throws when storage is missing or broken', () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadProgress(null)).toEqual(empty);
    expect(loadProgress(broken)).toEqual(empty);
    expect(saveProgress(broken, empty)).toBe(false);
  });
});
