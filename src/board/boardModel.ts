// Pure board editing logic. No React here, so it can be unit tested.

import type { CircuitElement, ElementType, Point, SolveResult } from '../sim/types';
import { fmtSI, UNIT } from '../sim/units';
import { bulbBrightness } from '../sim/bulb';
import { SUBSTEPS } from '../sim/simulation';
import type { Artifacts } from '../sim/artifacts';

/** Pixels per grid unit. */
export const GRID = 30;
/** Board size in grid units. */
export const BOARD_W = 28;
export const BOARD_H = 18;

export type Tool = 'select' | ElementType;

export interface PartInfo {
  type: ElementType;
  name: string;
  /** Prefix for display labels such as R1. */
  prefix: string;
  /** Unit symbol for the value field, or '' if the part has no value. */
  unit: string;
  defaultValue: number;
}

export const PARTS: PartInfo[] = [
  { type: 'W', name: 'Wire', prefix: 'W', unit: '', defaultValue: 0 },
  { type: 'R', name: 'Resistor', prefix: 'R', unit: UNIT.R, defaultValue: 1000 },
  { type: 'C', name: 'Capacitor', prefix: 'C', unit: UNIT.C, defaultValue: 100e-6 },
  { type: 'L', name: 'Inductor', prefix: 'L', unit: UNIT.L, defaultValue: 10e-3 },
  { type: 'V', name: 'Battery', prefix: 'V', unit: UNIT.V, defaultValue: 9 },
  { type: 'I', name: 'Current source', prefix: 'I', unit: UNIT.I, defaultValue: 1e-3 },
  { type: 'SW', name: 'Switch', prefix: 'S', unit: '', defaultValue: 0 },
  { type: 'GND', name: 'Ground', prefix: 'G', unit: '', defaultValue: 0 },
  { type: 'AM', name: 'Ammeter', prefix: 'A', unit: '', defaultValue: 0 },
  { type: 'VM', name: 'Voltmeter', prefix: 'VM', unit: '', defaultValue: 0 },
  { type: 'B', name: 'Bulb', prefix: 'Bulb', unit: UNIT.R, defaultValue: 100 },
];

export const partInfo = (type: ElementType): PartInfo => PARTS.find((p) => p.type === type)!;

/** True for parts with an editable numeric value. */
export const hasValue = (type: ElementType): boolean => partInfo(type).unit !== '';

/** Values that must be positive to make physical sense. Sources may be negative. */
export const mustBePositive = (type: ElementType): boolean =>
  type === 'R' || type === 'C' || type === 'L' || type === 'B';

export function makeElement(id: string, type: ElementType, a: Point, b: Point): CircuitElement {
  const el: CircuitElement = { id, type, a, b: type === 'GND' ? a : b, value: partInfo(type).defaultValue };
  if (type === 'SW') el.closed = true;
  if (type === 'B') el.rated = 1;
  return el;
}

/** Display labels in placement order per type, such as R1, R2, S1. Wires and grounds get none. */
export function labelsFor(elements: CircuitElement[]): Record<string, string> {
  const counts: Partial<Record<ElementType, number>> = {};
  const out: Record<string, string> = {};
  for (const e of elements) {
    if (e.type === 'W' || e.type === 'GND') continue;
    counts[e.type] = (counts[e.type] ?? 0) + 1;
    out[e.id] = `${partInfo(e.type).prefix}${counts[e.type]}`;
  }
  return out;
}

export const samePoint = (p: Point, q: Point) => p[0] === q[0] && p[1] === q[1];

export const clampPoint = (p: Point): Point => [
  Math.min(Math.max(p[0], 0), BOARD_W),
  Math.min(Math.max(p[1], 0), BOARD_H),
];

/** Snap a board pixel position to the nearest grid point. */
export const snap = (x: number, y: number): Point => clampPoint([Math.round(x / GRID), Math.round(y / GRID)]);

/** Rotate a part 90 degrees clockwise (on screen) about its `a` end, keeping it on the board. */
export function rotated(e: CircuitElement): CircuitElement {
  if (e.type === 'GND') return e;
  const dx = e.b[0] - e.a[0];
  const dy = e.b[1] - e.a[1];
  // Screen y points down, so clockwise is (dx, dy) -> (-dy, dx).
  let b: Point = [e.a[0] - dy, e.a[1] + dx];
  let a = e.a;
  // If the rotated part leaves the board, shift the whole part back on.
  const shiftX = b[0] < 0 ? -b[0] : b[0] > BOARD_W ? BOARD_W - b[0] : 0;
  const shiftY = b[1] < 0 ? -b[1] : b[1] > BOARD_H ? BOARD_H - b[1] : 0;
  a = [a[0] + shiftX, a[1] + shiftY];
  b = [b[0] + shiftX, b[1] + shiftY];
  return { ...e, a, b };
}

/** Move one end of a part. Grounds move as a whole. Refuses a zero length part. */
export function withEndpoint(e: CircuitElement, end: 'a' | 'b', p: Point): CircuitElement {
  if (e.type === 'GND') return { ...e, a: p, b: p };
  const other = end === 'a' ? e.b : e.a;
  if (samePoint(p, other)) return e;
  return { ...e, [end]: p };
}

/** Move a whole part by a grid offset, refusing moves that leave the board. */
export function translated(e: CircuitElement, dx: number, dy: number): CircuitElement {
  const a: Point = [e.a[0] + dx, e.a[1] + dy];
  const b: Point = [e.b[0] + dx, e.b[1] + dy];
  const inside = (p: Point) => p[0] >= 0 && p[0] <= BOARD_W && p[1] >= 0 && p[1] <= BOARD_H;
  if (!inside(a) || !inside(b)) return e;
  return { ...e, a, b };
}

/**
 * Color for a node voltage. 0 V is gray, the most positive voltage on the board is red,
 * the most negative is blue.
 */
export function voltageColor(v: number | undefined, vMax: number, vMin: number): string {
  if (v === undefined || !Number.isFinite(v)) return '#94a3b8';
  const gray = [100, 116, 139];
  const red = [220, 38, 38];
  const blue = [37, 99, 235];
  let t = 0;
  let target = gray;
  if (v > 0 && vMax > 0) {
    t = Math.min(v / vMax, 1);
    target = red;
  } else if (v < 0 && vMin < 0) {
    t = Math.min(v / vMin, 1);
    target = blue;
  }
  const mix = gray.map((g, i) => Math.round(g + (target[i] - g) * t));
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
}

export interface Readings {
  voltage: string;
  current: string;
  power: string;
}

/** Whether a part's voltage and current readings are artifacts (not physical numbers). */
export interface ArtifactFlags {
  v: boolean;
  i: boolean;
}
const NO_FLAGS: ArtifactFlags = { v: false, i: false };

export const flagsFor = (art: Artifacts, id: string): ArtifactFlags => ({ v: art.v.has(id), i: art.i.has(id) });

/**
 * Inspector readings for a part. Signs follow the solver: V = V(a) - V(b), I flows a -> b
 * through the part. Power is shown as a magnitude with "absorbed" or "supplied". Readings
 * flagged as artifacts show NOT_REAL instead of a number.
 */
export function readingsFor(
  e: CircuitElement,
  r: SolveResult,
  wireI: Record<string, number> = {},
  art: ArtifactFlags = NO_FLAGS,
): Readings {
  if (!r.ok) return { voltage: '—', current: '—', power: '—' };
  if (e.type === 'GND') return { voltage: '0 V', current: '—', power: '—' };
  const v = r.elV[e.id];
  const i = r.elI[e.id] ?? wireI[e.id] ?? null;
  const p = r.elP[e.id];
  let power = '—';
  if (p !== null && p !== undefined && e.type !== 'VM' && e.type !== 'AM') {
    if (art.v || art.i) power = NOT_REAL;
    else if (Math.abs(p) < 1e-13) power = '0 W';
    else power = `${fmtSI(Math.abs(p), UNIT.P)} ${p > 0 ? 'absorbed' : 'supplied'}`;
  }
  return { voltage: fmtReading(v, UNIT.V, art.v), current: fmtReading(i, UNIT.I, art.i), power };
}

/** Shown instead of a reading flagged by findArtifacts (src/sim/artifacts.ts). */
export const NOT_REAL = 'not a real value (see the warning)';

export function fmtReading(x: number | null | undefined, unit: string, artifact = false): string {
  if (artifact && x !== null && x !== undefined) return NOT_REAL;
  return fmtSI(x, unit);
}

/** Which quantity a part's board label shows: current for most parts, voltage for some. */
export function boardQuantity(type: ElementType): 'V' | 'I' | null {
  switch (type) {
    case 'AM':
    case 'R':
    case 'B':
    case 'L':
    case 'V':
      return 'I';
    case 'VM':
    case 'C':
    case 'I':
      return 'V';
    default:
      return null;
  }
}

/** Short reading drawn next to a part on the board. Magnitudes only; dots will show direction. */
export function boardReading(e: CircuitElement, r: SolveResult, art: ArtifactFlags = NO_FLAGS): string {
  if (!r.ok) return '';
  const q = boardQuantity(e.type);
  if (q === null) return '';
  if (q === 'V' && art.v) return '—';
  if (q === 'I' && art.i) return '—';
  if (e.type === 'VM') return fmtSI(r.elV[e.id], UNIT.V);
  return q === 'I' ? fmtSI(Math.abs(r.elI[e.id] ?? 0), UNIT.I) : fmtSI(Math.abs(r.elV[e.id] ?? 0), UNIT.V);
}

export interface PredictView {
  predictMode: boolean;
  revealAll: boolean;
  predictions: Record<string, unknown>;
}

/**
 * In predict mode a reading stays hidden until the student has predicted it (or chosen Reveal
 * all). Each quantity is revealed on its own, so predicting the voltage does not give away the
 * current. With no quantity given, asks whether anything about the part is revealed. Outside
 * predict mode everything shows.
 */
export function isRevealed(id: string, v: PredictView, q?: 'V' | 'I'): boolean {
  if (!v.predictMode || v.revealAll) return true;
  if (q) return `${id}:${q}` in v.predictions;
  return `${id}:V` in v.predictions || `${id}:I` in v.predictions;
}

/** Board-wide hints (wire colors, current dots, the scope) also give answers away. */
export const showsHints = (v: PredictView): boolean => !v.predictMode || v.revealAll;

/** Value label drawn next to a part, such as "1 kΩ" or "closed". */
export function valueLabel(e: CircuitElement): string {
  if (e.type === 'SW') return e.closed ? 'closed' : 'open';
  if (!hasValue(e.type)) return '';
  return fmtSI(e.value, partInfo(e.type).unit);
}

/** Bulb brightness 0..1 for drawing. */
export function brightnessOf(e: CircuitElement, r: SolveResult): number {
  if (e.type !== 'B' || !r.ok) return 0;
  return bulbBrightness(r.elP[e.id] ?? null, e.rated);
}

/** Dot speed in pixels per second: the largest current on the board moves at DOT_MAX_SPEED. */
export const DOT_MAX_SPEED = 90;
export const DOT_SPACING = 18;

export function dotSpeed(i: number | null | undefined, iMax: number): number {
  if (i === null || i === undefined || !Number.isFinite(i) || iMax <= 0) return 0;
  if (Math.abs(i) < 1e-12 || Math.abs(i) < iMax * 1e-3) return 0;
  // A battery or wire can carry more than any one resistor; cap it at the top speed.
  return Math.max(-DOT_MAX_SPEED, Math.min(DOT_MAX_SPEED, (DOT_MAX_SPEED * i) / iMax));
}

/** Advance a dot phase (pixels along a -> b) and wrap it into [0, DOT_SPACING). */
export function advancePhase(phase: number, speed: number, dtWall: number): number {
  const next = phase + speed * dtWall;
  return ((next % DOT_SPACING) + DOT_SPACING) % DOT_SPACING;
}

/** Distances from the a end at which to draw dots on a part of length len. */
export function dotOffsets(phase: number, len: number): number[] {
  const out: number[] = [];
  for (let s = phase; s < len; s += DOT_SPACING) out.push(s);
  return out;
}

/**
 * Most solver steps (displayed steps x substeps) in one animation frame, so a slow frame or a
 * return to a hidden tab cannot freeze the page.
 */
export const MAX_SOLVES_PER_FRAME = 1600;

/**
 * How many simulation steps one animation frame should take. `owed` carries the fraction left
 * over from earlier frames. At speed 1, one second of wall time is stepsPerSecond steps.
 */
export function stepsForFrame(
  owed: number,
  elapsedMs: number,
  speed: number,
  stepsPerSecond: number,
  substeps = SUBSTEPS,
): { n: number; owed: number } {
  const total = owed + (elapsedMs / 1000) * stepsPerSecond * speed;
  const maxSteps = Math.max(1, Math.floor(MAX_SOLVES_PER_FRAME / substeps));
  const n = Math.min(Math.floor(total), maxSteps);
  // Do not bank more than one step of debt after a slow frame, or playback would lurch.
  return { n, owed: Math.min(total - n, 1) };
}
