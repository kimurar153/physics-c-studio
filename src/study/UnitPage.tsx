import { useEffect, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { progressId, TEMPLATE_QUESTIONS, TEMPLATE_UNIT, UNIT_CONTENT, UNIT_QUESTIONS } from '../content/load';
import type { Question, SectionName, UnitContent } from '../content/parse';
import { AP_CENTRAL_FRQ, COURSE_NAME, unitInfo } from '../content/units';
import { SimView } from '../sims/SimView';
import { unitScore, useProgressStore } from '../store/progressStore';
import { Markdown } from './Equation';
import { QuestionCard } from './QuestionCard';

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = title.toLowerCase().replace(/[^a-z]+/g, '-');
  return (
    <section className="space-y-2" aria-labelledby={id}>
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** The unit page, in PLANNING.md order: notes, equations, example, interactive, practice, mistakes. */
function UnitView({ content, questions, pidUnit }: { content: UnitContent; questions: Question[]; pidUnit: number | 'template' }) {
  const progress = useProgressStore((s) => s.questions);
  const ids = questions.map((q) => progressId(pidUnit, q.id));
  const score = unitScore(progress, ids);
  const notes = (name: SectionName) => <Markdown text={content.sections[name]} />;

  return (
    <article className="space-y-6">
      <header className="space-y-1">
        <p className="text-sm text-slate-500">
          Unit {content.unit} · {COURSE_NAME[content.course]}
        </p>
        <h1 className="text-2xl font-semibold">{content.title}</h1>
        <ul className="flex flex-wrap gap-1.5 pt-1">
          {content.topics.map((t) => (
            <li key={t} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">
              {t}
            </li>
          ))}
        </ul>
      </header>

      <Section title="Summary">{notes('Summary')}</Section>
      <Section title="Key equations">{notes('Key equations')}</Section>
      <Section title="Worked example">{notes('Worked example')}</Section>
      <Section title="Try it">
        {notes('Try it')}
        <div className="flex flex-wrap gap-2">
          {content.interactives.map((it) =>
            it.kind === 'board' ? (
              <Link
                key={it.preset}
                to={`/board?preset=${encodeURIComponent(it.preset)}`}
                className="inline-block rounded bg-slate-900 px-4 py-2 text-sm text-white hover:bg-slate-700"
              >
                Open “{it.preset}” on the board
              </Link>
            ) : (
              <SimView key={it.id} id={it.id} />
            ),
          )}
        </div>
      </Section>

      <Section title="Practice">
        {questions.length > 0 ? (
          <p className="text-sm text-slate-500" data-testid="unit-score">
            {score.solved} of {score.total} solved
          </p>
        ) : (
          <p className="text-sm text-slate-500">Practice questions are coming soon.</p>
        )}
        {questions.map((q, k) => (
          <QuestionCard key={ids[k]} question={q} pid={ids[k]} number={k + 1} />
        ))}
        <p className="text-sm text-slate-600">
          These questions are original to this app. For real exam practice, work through the released free response
          questions on{' '}
          <a href={AP_CENTRAL_FRQ[content.course]} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">
            AP Central
          </a>
          .
        </p>
      </Section>

      <Section title="Common mistakes">{notes('Common mistakes')}</Section>
    </article>
  );
}

const BackLink = () => (
  <Link to="/study" className="text-sm text-blue-700 underline">
    ← All units
  </Link>
);

export default function UnitPage() {
  const { unit = '' } = useParams();
  const n = /^\d{1,2}$/.test(unit) ? Number(unit) : NaN;
  const info = unitInfo(n);
  const content = info ? UNIT_CONTENT.get(n) : undefined;
  const visit = useProgressStore((s) => s.visit);
  useEffect(() => {
    if (content) visit(n);
  }, [content, n, visit]);

  if (!info) {
    return (
      <section className="space-y-2">
        <h1 className="text-xl font-semibold">No such unit</h1>
        <BackLink />
      </section>
    );
  }

  if (!content) {
    return (
      <section className="space-y-3">
        <BackLink />
        <p className="text-sm text-slate-500">
          Unit {info.unit} · {COURSE_NAME[info.course]}
        </p>
        <h1 className="text-2xl font-semibold">{info.title}</h1>
        <p className="text-slate-700">{info.topics}.</p>
        <p className="rounded bg-slate-100 px-3 py-2 text-sm text-slate-600">
          Notes, equations, a worked example, and practice for this unit are coming soon. Planned interactive:{' '}
          {info.interactive}.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <BackLink />
      {/* Keyed by unit, so answers typed in one unit never carry into another. */}
      <UnitView key={n} content={content} questions={UNIT_QUESTIONS.get(n) ?? []} pidUnit={n} />
    </div>
  );
}

/** Preview of the format reference files, for whoever writes unit content. */
export function TemplatePage() {
  if (!TEMPLATE_UNIT) {
    return <p className="text-red-700">The template unit file does not parse. Run npm test to see why.</p>;
  }
  return (
    <div className="space-y-4">
      <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Format preview of <code>src/content/units/_template.md</code> and <code>_template.json</code>. This is not a real
        unit.
      </p>
      <UnitView content={TEMPLATE_UNIT} questions={TEMPLATE_QUESTIONS ?? []} pidUnit="template" />
    </div>
  );
}
