import { Link, useParams } from 'react-router';
import { isSimId, SIM_TITLES, type SimId } from '../sims/ids';
import { SimView } from '../sims/SimView';

/** Every interactive in one place. */
export default function SimsPage() {
  const { id = 'field-lines' } = useParams();
  return (
    <section className="space-y-4">
      <Link to="/study" className="text-sm text-blue-700 underline">
        ← All units
      </Link>
      <h1 className="text-xl font-semibold">Interactives</h1>
      <nav aria-label="Interactives" className="flex flex-wrap gap-1">
        {(Object.keys(SIM_TITLES) as SimId[]).map((k) => (
          <Link
            key={k}
            to={`/study/sims/${k}`}
            aria-current={k === id ? 'page' : undefined}
            className={`rounded border px-2.5 py-1 text-sm ${k === id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white hover:bg-slate-100'}`}
          >
            {SIM_TITLES[k]}
          </Link>
        ))}
      </nav>
      {isSimId(id) ? <SimView key={id} id={id} heading="h2" /> : <p>No such interactive.</p>}
    </section>
  );
}
