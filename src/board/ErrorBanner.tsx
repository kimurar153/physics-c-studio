import { useCircuitStore } from '../store/circuitStore';
import type { Problem } from '../sim/diagnose';

/** Problems with the circuit in plain language. Clicking one selects the part involved. */
export function ErrorBanner({ problems }: { problems: Problem[] }) {
  const select = useCircuitStore((s) => s.select);
  const setTool = useCircuitStore((s) => s.setTool);
  if (problems.length === 0) return null;
  const errors = problems.filter((p) => p.severity === 'error');
  const warnings = problems.filter((p) => p.severity === 'warning');

  const list = (items: Problem[], tone: 'error' | 'warning') => (
    <ul
      role={tone === 'error' ? 'alert' : 'status'}
      data-testid={`banner-${tone}`}
      className={`space-y-1 rounded px-3 py-2 text-sm ${
        tone === 'error' ? 'border border-red-200 bg-red-50 text-red-800' : 'border border-amber-200 bg-amber-50 text-amber-900'
      }`}
    >
      {items.map((p, i) => (
        <li key={`${p.code}:${p.parts.join(',')}:${i}`} className="flex items-start gap-2">
          <span aria-hidden className="mt-0.5 font-bold">
            {tone === 'error' ? '!' : '•'}
          </span>
          <span className="flex-1">{p.message}</span>
          {p.parts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setTool('select');
                select(p.parts[0]);
              }}
              className="shrink-0 rounded border border-current/30 px-2 py-0.5 text-xs hover:bg-white/60"
            >
              Show
            </button>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="space-y-2">
      {errors.length > 0 && list(errors, 'error')}
      {warnings.length > 0 && list(warnings, 'warning')}
    </div>
  );
}
