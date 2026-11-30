import { useCircuitStore } from '../store/circuitStore';
import { PARTS, type Tool } from './boardModel';

const TOOLS: { tool: Tool; name: string }[] = [
  { tool: 'select', name: 'Select' },
  ...PARTS.map((p) => ({ tool: p.type as Tool, name: p.name })),
];

export function Toolbar() {
  const tool = useCircuitStore((s) => s.tool);
  const setTool = useCircuitStore((s) => s.setTool);
  const pendingStart = useCircuitStore((s) => s.pendingStart);

  const hint =
    tool === 'select'
      ? 'Click a part to inspect it. Drag a part to move it, or drag a blue handle to rewire. R rotates, Delete removes.'
      : tool === 'GND'
        ? 'Click a grid point to place ground. Esc returns to Select.'
        : pendingStart
          ? 'Now click the end point. Esc cancels.'
          : 'Click a start point on the grid, then an end point. Esc returns to Select.';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Parts">
        {TOOLS.map((t) => (
          <button
            key={t.tool}
            type="button"
            onClick={() => setTool(t.tool)}
            aria-pressed={tool === t.tool}
            className={`rounded border px-2.5 py-1 text-sm ${
              tool === t.tool
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t.name}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
}
