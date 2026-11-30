import { useMemo, useState, type PointerEvent } from 'react';
import type { CircuitElement, Point } from '../sim/types';
import { keyOf } from '../sim/solver';
import { useCircuitStore } from '../store/circuitStore';
import {
  BOARD_H,
  BOARD_W,
  boardQuantity,
  boardReading,
  flagsFor,
  brightnessOf,
  GRID,
  isRevealed,
  labelsFor,
  showsHints,
  snap,
  translated,
  valueLabel,
  voltageColor,
  withEndpoint,
} from './boardModel';
import { PartSymbol } from './PartSymbol';
import { CurrentDots } from './CurrentDots';
import { useSolution } from './useSolution';

type Drag = {
  id: string;
  orig: CircuitElement;
  /** Grid point where the drag started and the last one applied. */
  start: Point;
  last: Point;
  moved: boolean;
} & ({ kind: 'end'; end: 'a' | 'b' } | { kind: 'move' });

const PAD = GRID;

/**
 * The board. `big` draws it at a fixed 900 units wide inside a sideways-scrolling box, for phones:
 * a horizontal swipe scrolls, and other gestures still edit. The page cannot be scrolled up or down
 * by touching the board then, only from outside it.
 */
export function CircuitBoard({ big = false }: { big?: boolean }) {
  const elements = useCircuitStore((s) => s.elements);
  const selectedId = useCircuitStore((s) => s.selectedId);
  const tool = useCircuitStore((s) => s.tool);
  const pendingStart = useCircuitStore((s) => s.pendingStart);
  const predictMode = useCircuitStore((s) => s.predictMode);
  const revealAll = useCircuitStore((s) => s.revealAll);
  const predictions = useCircuitStore((s) => s.predictions);
  const { placeAt, select, update, toggleSwitch } = useCircuitStore.getState();
  const { result, wireI, problems, artifacts } = useSolution();
  const view = { predictMode, revealAll, predictions };
  const hints = showsHints(view);

  // Parts named in a problem get a red (error) or amber (warning) outline.
  const flagged = useMemo(() => {
    const m = new Map<string, 'error' | 'warning'>();
    for (const p of problems) for (const id of p.parts) if (m.get(id) !== 'error') m.set(id, p.severity);
    return m;
  }, [problems]);

  const [hover, setHover] = useState<Point | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const labels = useMemo(() => labelsFor(elements), [elements]);

  // Color scale from real voltages only: a node held up by an artifact (a stuck source at
  // 1 GV) would otherwise wash the rest of the circuit out to gray. Stuck nodes are skipped by
  // point, since a wire touching one is never flagged itself (a wire has 0 V across it).
  const [vMax, vMin] = useMemo(() => {
    const vs: number[] = [];
    for (const e of elements) {
      if (e.type === 'GND' || artifacts.v.has(e.id)) continue;
      for (const p of [e.a, e.b]) {
        const k = keyOf(p);
        const v = result.nodeV[k];
        if (v !== undefined && !artifacts.nodes.has(k)) vs.push(v);
      }
    }
    return vs.length ? [Math.max(...vs), Math.min(...vs)] : [0, 0];
  }, [result, elements, artifacts]);
  // In predict mode wire colors would give the answers away, so they stay neutral.
  const colorAt = (p: Point) =>
    voltageColor(
      result.ok && hints && !artifacts.nodes.has(keyOf(p)) ? result.nodeV[keyOf(p)] : undefined,
      vMax,
      vMin,
    );

  // Points where three or more part ends meet get a junction dot.
  const junctions = useMemo(() => {
    const count = new Map<string, number>();
    for (const e of elements) {
      if (e.type === 'GND') continue;
      for (const p of [e.a, e.b]) count.set(keyOf(p), (count.get(keyOf(p)) ?? 0) + 1);
    }
    return [...count].filter(([, n]) => n >= 3).map(([k]) => k.split(',').map(Number) as Point);
  }, [elements]);

  const toGrid = (ev: PointerEvent): Point | null => {
    const svg = (ev.currentTarget as Element).closest('svg');
    const ctm = svg?.getScreenCTM();
    if (!ctm) return null;
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
    return snap(pt.x, pt.y);
  };

  const onBackgroundDown = (ev: PointerEvent) => {
    const p = toGrid(ev);
    if (!p) return;
    if (tool === 'select') select(null);
    else placeAt(p);
  };

  const startDrag = (ev: PointerEvent, d: Drag) => {
    ev.stopPropagation();
    // Capture keeps move events coming while the pointer is outside the part; they bubble to the svg.
    // The pointer can already be gone (a gesture the browser took over); the drag still starts.
    try {
      (ev.target as Element).setPointerCapture(ev.pointerId);
    } catch {
      // Without capture, moves still bubble to the svg while the pointer is over it.
    }
    setDrag(d);
  };

  const onPartDown = (ev: PointerEvent, el: CircuitElement) => {
    if (tool !== 'select') return; // let the click fall through to placement
    const p = toGrid(ev);
    if (!p) return;
    select(el.id);
    startDrag(ev, { kind: 'move', id: el.id, start: p, last: p, moved: false, orig: el });
  };

  const onHandleDown = (ev: PointerEvent, el: CircuitElement, end: 'a' | 'b') => {
    const p = toGrid(ev);
    if (!p) return;
    startDrag(ev, { kind: 'end', end, id: el.id, start: p, last: p, moved: false, orig: el });
  };

  const onMove = (ev: PointerEvent) => {
    const p = toGrid(ev);
    if (!p) return;
    if (!hover || hover[0] !== p[0] || hover[1] !== p[1]) setHover(p);
    if (!drag || (drag.last[0] === p[0] && drag.last[1] === p[1])) return;
    const next =
      drag.kind === 'end'
        ? withEndpoint(drag.orig, drag.end, p)
        : translated(drag.orig, p[0] - drag.start[0], p[1] - drag.start[1]);
    update(drag.id, { a: next.a, b: next.b });
    setDrag({ ...drag, last: p, moved: true });
  };

  // Pointer capture is released automatically on pointerup.
  const onUp = () => {
    // A click on a switch, without dragging it, flips it.
    if (drag && drag.kind === 'move' && !drag.moved && drag.orig.type === 'SW') toggleSwitch(drag.id);
    setDrag(null);
  };

  const selected = elements.find((e) => e.id === selectedId);
  const W = BOARD_W * GRID;
  const H = BOARD_H * GRID;

  return (
    <svg
      viewBox={`${-PAD} ${-PAD} ${W + 2 * PAD} ${H + 2 * PAD}`}
      className={`light-island select-none rounded-lg border border-slate-200 bg-white ${big ? 'w-[900px] max-w-none touch-pan-x' : 'w-full touch-none'} ${
        tool === 'select' ? '' : 'cursor-crosshair'
      }`}
      onPointerMove={onMove}
      onPointerUp={onUp}
      // A swipe that turns into a scroll (Bigger board) ends in pointercancel, not pointerup. Drop
      // the drag, or the part would follow the next touch.
      onPointerCancel={() => setDrag(null)}
      onPointerLeave={() => setHover(null)}
      role="application"
      aria-label="Circuit board"
    >
      <defs>
        <pattern id="grid-dots" width={GRID} height={GRID} patternUnits="userSpaceOnUse" x={-GRID / 2} y={-GRID / 2}>
          <circle cx={GRID / 2} cy={GRID / 2} r={1.4} fill="#cbd5e1" />
        </pattern>
      </defs>
      <rect
        x={-PAD}
        y={-PAD}
        width={W + 2 * PAD}
        height={H + 2 * PAD}
        fill="url(#grid-dots)"
        onPointerDown={onBackgroundDown}
        data-testid="board-background"
      />

      {selected && selected.type !== 'GND' && (
        <line
          x1={selected.a[0] * GRID}
          y1={selected.a[1] * GRID}
          x2={selected.b[0] * GRID}
          y2={selected.b[1] * GRID}
          stroke="#3b82f6"
          strokeOpacity={0.25}
          strokeWidth={18}
          strokeLinecap="round"
          pointerEvents="none"
        />
      )}
      {selected && selected.type === 'GND' && (
        <circle cx={selected.a[0] * GRID} cy={selected.a[1] * GRID + 10} r={16} fill="#3b82f6" fillOpacity={0.2} pointerEvents="none" />
      )}

      {elements.map((el) => {
        const flag = flagged.get(el.id);
        if (!flag) return null;
        const color = flag === 'error' ? '#dc2626' : '#d97706';
        return el.type === 'GND' ? (
          <circle key={`flag-${el.id}`} cx={el.a[0] * GRID} cy={el.a[1] * GRID + 10} r={18} fill="none" stroke={color} strokeWidth={3} strokeDasharray="5 4" pointerEvents="none" />
        ) : (
          <line
            key={`flag-${el.id}`}
            x1={el.a[0] * GRID}
            y1={el.a[1] * GRID}
            x2={el.b[0] * GRID}
            y2={el.b[1] * GRID}
            stroke={color}
            strokeOpacity={0.35}
            strokeWidth={22}
            strokeLinecap="round"
            pointerEvents="none"
            data-testid={`flag-${el.id}`}
          />
        );
      })}

      {elements.map((el) => (
        <g key={el.id} pointerEvents="none">
          <PartSymbol
            el={el}
            colorA={colorAt(el.a)}
            colorB={colorAt(el.b)}
            // Glow shows power (P = V I), so it needs both quantities, like the power reading.
            brightness={
              isRevealed(el.id, view, 'V') &&
              isRevealed(el.id, view, 'I') &&
              !artifacts.v.has(el.id) &&
              !artifacts.i.has(el.id)
                ? brightnessOf(el, result)
                : 0
            }
          />
        </g>
      ))}

      {hints && <CurrentDots elements={elements} result={result} wireI={wireI} fakeCurrent={artifacts.i} />}

      {junctions.map((p) => (
        <circle key={keyOf(p)} cx={p[0] * GRID} cy={p[1] * GRID} r={4} fill={colorAt(p)} pointerEvents="none" />
      ))}

      {elements.map((el) => (
        <PartLabel
          key={el.id}
          el={el}
          label={labels[el.id]}
          reading={
            isRevealed(el.id, view, boardQuantity(el.type) ?? undefined)
              ? boardReading(el, result, flagsFor(artifacts, el.id))
              : boardReading(el, result) && '?'
          }
        />
      ))}

      {/* Invisible hit areas, on top so parts are easy to click. */}
      {tool === 'select' &&
        elements.map((el) =>
          el.type === 'GND' ? (
            <circle
              key={el.id}
              cx={el.a[0] * GRID}
              cy={el.a[1] * GRID + 10}
              r={14}
              fill="transparent"
              className="cursor-move"
              onPointerDown={(ev) => onPartDown(ev, el)}
              data-testid={`part-${el.id}`}
            />
          ) : (
            <line
              key={el.id}
              x1={el.a[0] * GRID}
              y1={el.a[1] * GRID}
              x2={el.b[0] * GRID}
              y2={el.b[1] * GRID}
              stroke="transparent"
              strokeWidth={16}
              className="cursor-move"
              onPointerDown={(ev) => onPartDown(ev, el)}
              data-testid={`part-${el.id}`}
            />
          ),
        )}

      {tool === 'select' &&
        selected &&
        selected.type !== 'GND' &&
        (['a', 'b'] as const).map((end) => (
          <circle
            key={end}
            cx={selected[end][0] * GRID}
            cy={selected[end][1] * GRID}
            r={7}
            fill="white"
            stroke="#2563eb"
            strokeWidth={2}
            className="cursor-grab"
            onPointerDown={(ev) => onHandleDown(ev, selected, end)}
          />
        ))}

      {/* Placement preview */}
      {tool !== 'select' && hover && (
        <circle cx={hover[0] * GRID} cy={hover[1] * GRID} r={5} fill="#2563eb" fillOpacity={0.5} pointerEvents="none" />
      )}
      {pendingStart && (
        <>
          <circle cx={pendingStart[0] * GRID} cy={pendingStart[1] * GRID} r={5} fill="#2563eb" pointerEvents="none" />
          {hover && (
            <line
              x1={pendingStart[0] * GRID}
              y1={pendingStart[1] * GRID}
              x2={hover[0] * GRID}
              y2={hover[1] * GRID}
              stroke="#2563eb"
              strokeWidth={2}
              strokeDasharray="6 4"
              pointerEvents="none"
            />
          )}
        </>
      )}
    </svg>
  );
}

function PartLabel({ el, label, reading }: { el: CircuitElement; label?: string; reading: string }) {
  if (!label) return null;
  const ax = el.a[0] * GRID;
  const ay = el.a[1] * GRID;
  const bx = el.b[0] * GRID;
  const by = el.b[1] * GRID;
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const horizontal = Math.abs(bx - ax) >= Math.abs(by - ay);
  const value = valueLabel(el);
  const meter = el.type === 'AM' || el.type === 'VM';
  const x = horizontal ? mx : mx + 22;
  const y = horizontal ? my - 34 : my - 8;
  const anchor = horizontal ? 'middle' : 'start';
  return (
    <g pointerEvents="none" fontSize={12} fontFamily="ui-sans-serif, system-ui, sans-serif">
      <text x={x} y={y} textAnchor={anchor} fill="#334155">
        <tspan fontWeight={600}>{label}</tspan>
        {value && <tspan dx={4}>{value}</tspan>}
      </text>
      {reading && (
        <text
          x={x}
          y={y + 15}
          textAnchor={anchor}
          fill={meter ? '#7c3aed' : '#0369a1'}
          fontWeight={meter ? 700 : 400}
          data-testid={`reading-${el.id}`}
        >
          {reading}
        </text>
      )}
    </g>
  );
}
