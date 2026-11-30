import { useId, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import type { Clock } from './useClock';
import { clampTo, W, type Vec, type View } from './view';

export function Drawing({ label, h, children }: { label: string; h: number; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${W} ${h}`}
      className="light-island w-full select-none rounded border border-slate-200 bg-white"
      role="group"
      aria-label={label}
    >
      {children}
    </svg>
  );
}

interface DragProps {
  view: View;
  at: Vec;
  onMove: (p: Vec) => void;
  onSelect?: () => void;
  label: string;
  r?: number;
  fill: string;
  text?: string;
  selected?: boolean;
}

/** A point that can be dragged, or moved with the arrow keys once focused. */
export function DragPoint({ view, at, onMove, onSelect, label, r = 13, fill, text, selected }: DragProps) {
  const p = view.px(at);
  const move = (ev: PointerEvent) => {
    if (!ev.currentTarget.hasPointerCapture(ev.pointerId)) return;
    const ctm = ev.currentTarget.closest('svg')?.getScreenCTM();
    if (!ctm) return;
    const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
    onMove(clampTo({ x: view.b.x0 + q.x / view.s, y: view.b.y1 - q.y / view.s }, view.b));
  };
  const key = (ev: KeyboardEvent) => {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const step = (view.b.x1 - view.b.x0) / 80;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
    if (!d) return;
    ev.preventDefault();
    onMove(clampTo({ x: at.x + d[0] * step, y: at.y + d[1] * step }, view.b));
  };
  return (
    <g
      tabIndex={0}
      role="button"
      aria-roledescription="draggable point"
      aria-label={`${label}, at ${at.x.toFixed(2)}, ${at.y.toFixed(2)} m. Drag, or use the arrow keys.`}
      className="group block cursor-grab touch-none outline-none"
      onPointerDown={(ev) => {
        if (ev.button !== 0) return;
        ev.currentTarget.setPointerCapture(ev.pointerId);
        onSelect?.();
      }}
      onFocus={onSelect}
      onPointerMove={move}
      onKeyDown={key}
    >
      {/* A larger target for fingers (Chrome ignores touch-action unless it is a block), and a ring that shows keyboard focus. */}
      <circle cx={p.x} cy={p.y} r={Math.max(r, 16)} fill="transparent" className="block touch-none" />
      <circle cx={p.x} cy={p.y} r={r + 5} fill="none" stroke="#0f172a" strokeWidth={2.5} strokeDasharray="4 3" className="opacity-0 group-focus-visible:opacity-100" />
      <circle cx={p.x} cy={p.y} r={r} fill={fill} stroke={selected ? '#0f172a' : 'white'} strokeWidth={selected ? 3 : 1.5} />
      {text && (
        <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={r * 0.85} fontWeight={700} fill="white">
          {text}
        </text>
      )}
    </g>
  );
}

/** An arrow from a point, in SVG units. */
export function Arrow({ from, dx, dy, color, width = 2 }: { from: Vec; dx: number; dy: number; color: string; width?: number }) {
  const len = Math.hypot(dx, dy);
  if (!(len > 0.5)) return null;
  const ux = dx / len;
  const uy = dy / len;
  const head = Math.min(8, len * 0.5);
  const tip = { x: from.x + dx, y: from.y + dy };
  const base = { x: tip.x - ux * head, y: tip.y - uy * head };
  return (
    <g pointerEvents="none">
      <line x1={from.x} y1={from.y} x2={base.x} y2={base.y} stroke={color} strokeWidth={width} />
      <polygon
        points={`${tip.x},${tip.y} ${base.x - uy * head * 0.45},${base.y + ux * head * 0.45} ${base.x + uy * head * 0.45},${base.y - ux * head * 0.45}`}
        fill={color}
      />
    </g>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  show: string;
  onChange: (v: number) => void;
  disabled?: boolean;
}

export function Slider({ label, value, min, max, step, show, onChange, disabled }: SliderProps) {
  const id = useId();
  return (
    <div className={`text-sm ${disabled ? 'opacity-50' : ''}`}>
      <div className="flex justify-between gap-2">
        <label htmlFor={id} className="text-slate-600">
          {label}
        </label>
        <span className="font-mono">{show}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={show}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-slate-800"
      />
    </div>
  );
}

/** Label and value pairs. */
export function Readings({ rows }: { rows: [label: string, value: string, testId?: string][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {rows.map(([label, value, testId]) => (
        <div key={label} className="contents">
          <dt className="text-slate-500">{label}</dt>
          <dd className="whitespace-nowrap text-right font-mono" data-testid={testId}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A row of choices where one is active. */
export function Choices<T extends string>({ label, value, options, onChange }: { label: string; value: T | null; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map(([v, name]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded border px-2.5 py-1 text-sm ${
            value === v ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white hover:bg-slate-100'
          }`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/** Drawing on the left, controls and readings on the right, a note underneath. */
export function SimLayout({ drawing, side, note }: { drawing: ReactNode; side: ReactNode; note: ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="grid gap-4 lg:grid-cols-[1fr_16rem]">
        <div className="min-w-0 space-y-2">{drawing}</div>
        <div className="space-y-3">{side}</div>
      </div>
      <p className="text-xs text-slate-500">{note}</p>
    </div>
  );
}

export function PlayButtons({ clock }: { clock: Clock }) {
  const cls = 'rounded border border-slate-300 bg-white px-3 py-1 text-sm hover:bg-slate-100';
  return (
    <div className="flex gap-2">
      <button type="button" className={cls} onClick={clock.toggle}>
        {clock.playing ? 'Pause' : 'Play'}
      </button>
      <button type="button" className={cls} onClick={clock.reset}>
        Reset
      </button>
    </div>
  );
}
