// Circuit files: save and load the board as JSON. No React here.
//
// A loaded file comes from outside the app, so parseFile checks every field and builds clean
// objects instead of trusting what it finds.

import type { CircuitElement, ElementType, Point, SolveMode } from '../sim/types';
import { PRESETS } from '../sim/presets';
import { BOARD_H, BOARD_W, mustBePositive, PARTS } from './boardModel';

export const FILE_APP = 'physics-c-studio';
export const FILE_VERSION = 1;
/** Largest file accepted, in characters. A full board is far smaller. */
export const MAX_FILE_CHARS = 1_000_000;
/**
 * Most parts a file may hold. The solver is dense (cost grows with the cube of the node count)
 * and Time mode solves every frame, and an autosaved board loads at startup, so a huge file could
 * freeze the page on every launch. A 28 x 18 grid holds far fewer useful parts than this.
 */
export const MAX_PARTS = 300;

export interface CircuitFile {
  app: typeof FILE_APP;
  version: typeof FILE_VERSION;
  name: string;
  mode: SolveMode;
  /** Preset the board came from, if any. */
  preset: string | null;
  /** True if the board is the preset exactly as built (its theory curve still applies). */
  intact: boolean;
  elements: CircuitElement[];
}

export interface BoardSnapshot {
  elements: CircuitElement[];
  mode: SolveMode;
  presetName: string;
  intact: boolean;
}

export function toFile(s: BoardSnapshot): CircuitFile {
  const preset = PRESETS.some((p) => p.name === s.presetName) ? s.presetName : null;
  return {
    app: FILE_APP,
    version: FILE_VERSION,
    name: preset ?? 'My circuit',
    mode: s.mode,
    preset,
    intact: s.intact && preset !== null,
    elements: s.elements.map(cleanElement),
  };
}

export const toJSON = (s: BoardSnapshot): string => JSON.stringify(toFile(s), null, 2);

/** Suggested download name, such as "rc-charging.json". */
export function fileName(s: BoardSnapshot): string {
  const base = toFile(s).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${base || 'circuit'}.json`;
}

/** Only the fields the app uses, in a fixed order. */
function cleanElement(e: CircuitElement): CircuitElement {
  const out: CircuitElement = { id: e.id, type: e.type, a: [e.a[0], e.a[1]], b: [e.b[0], e.b[1]], value: e.value };
  if (e.type === 'SW') out.closed = e.closed === true;
  if (e.type === 'B' && e.rated !== undefined) out.rated = e.rated;
  return out;
}

export type ParseResult = { ok: true; file: CircuitFile } | { ok: false; error: string };

const TYPES = new Set<string>(PARTS.map((p) => p.type));

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function parsePoint(x: unknown): Point | null {
  if (!Array.isArray(x) || x.length !== 2) return null;
  const [px, py] = x;
  if (!Number.isInteger(px) || !Number.isInteger(py)) return null;
  if (px < 0 || px > BOARD_W || py < 0 || py > BOARD_H) return null;
  return [px, py];
}

/** Parse and check a circuit file. Never throws. */
export function parseFile(text: string): ParseResult {
  const fail = (error: string): ParseResult => ({ ok: false, error });
  if (typeof text !== 'string') return fail('The file is empty.');
  if (text.length > MAX_FILE_CHARS) return fail('The file is too large to be a circuit.');
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return fail('The file is not valid JSON.');
  }
  if (!isObject(data) || data.app !== FILE_APP) return fail('This is not a Physics C Studio circuit file.');
  if (data.version !== FILE_VERSION) return fail(`Unsupported file version ${String(data.version)}.`);
  const mode: SolveMode = data.mode === 'tran' ? 'tran' : 'dc';
  if (!Array.isArray(data.elements)) return fail('The file has no list of parts.');
  if (data.elements.length > MAX_PARTS) return fail(`The file has more than ${MAX_PARTS} parts.`);

  const ids = new Set<string>();
  const elements: CircuitElement[] = [];
  for (let i = 0; i < data.elements.length; i++) {
    const raw = data.elements[i];
    const where = `Part ${i + 1}`;
    if (!isObject(raw)) return fail(`${where} is not an object.`);
    const { id, type, value } = raw;
    if (typeof id !== 'string' || id.length === 0 || id.length > 64) return fail(`${where} has a bad id.`);
    if (ids.has(id)) return fail(`${where} repeats the id "${id}".`);
    ids.add(id);
    if (typeof type !== 'string' || !TYPES.has(type)) return fail(`${where} has an unknown type.`);
    const a = parsePoint(raw.a);
    const b = type === 'GND' ? (parsePoint(raw.b) ?? a) : parsePoint(raw.b);
    if (!a || !b) return fail(`${where} has an end off the board or not on a grid point.`);
    if (type !== 'GND' && a[0] === b[0] && a[1] === b[1]) return fail(`${where} has both ends on the same point.`);
    if (typeof value !== 'number' || !Number.isFinite(value)) return fail(`${where} has a value that is not a number.`);
    if (mustBePositive(type as ElementType) && value <= 0) return fail(`${where} needs a value greater than zero.`);
    const el: CircuitElement = { id, type: type as ElementType, a, b: type === 'GND' ? a : b, value };
    if (type === 'SW') {
      if (typeof raw.closed !== 'boolean') return fail(`${where} is a switch with no open or closed state.`);
      el.closed = raw.closed;
    }
    if (type === 'B' && raw.rated !== undefined) {
      if (typeof raw.rated !== 'number' || !Number.isFinite(raw.rated) || raw.rated <= 0) {
        return fail(`${where} has a bad bulb rating.`);
      }
      el.rated = raw.rated;
    }
    elements.push(el);
  }

  const preset = typeof data.preset === 'string' && PRESETS.some((p) => p.name === data.preset) ? data.preset : null;
  const intact = data.intact === true && preset !== null;
  const name = typeof data.name === 'string' ? data.name.slice(0, 80) : 'My circuit';
  return { ok: true, file: { app: FILE_APP, version: FILE_VERSION, name, mode, preset, intact, elements } };
}
