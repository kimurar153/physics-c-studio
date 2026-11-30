import { beforeEach, describe, expect, it } from 'vitest';
import { fileName, MAX_FILE_CHARS, MAX_PARTS, parseFile, toFile, toJSON } from '../src/board/circuitFile';
import { labelsFor, readingsFor } from '../src/board/boardModel';
import { AUTOSAVE_KEY, loadBoard, saveBoard, type StorageLike } from '../src/board/autosave';
import { PRESETS } from '../src/sim/presets';
import { solveCircuit } from '../src/sim/solver';
import { useCircuitStore } from '../src/store/circuitStore';

const store = () => useCircuitStore.getState();
const snapshot = () => {
  const s = store();
  return { elements: s.elements, mode: s.mode, presetName: s.presetName, intact: s.intact };
};

/** A valid file text with one field changed in its first part. */
function withPart(change: Record<string, unknown>): string {
  store().loadPreset('Voltage divider');
  const f = toFile(snapshot()) as unknown as { elements: Record<string, unknown>[] };
  f.elements[0] = { ...f.elements[0], ...change };
  return JSON.stringify(f);
}

describe('save and load round trip', () => {
  it('every preset survives save then load with identical parts and readings', () => {
    for (const p of PRESETS) {
      store().loadPreset(p.name);
      const parsed = parseFile(toJSON(snapshot()));
      expect(parsed.ok, p.name).toBe(true);
      if (!parsed.ok) continue;
      expect(parsed.file.elements).toEqual(store().elements);
      expect(parsed.file).toMatchObject({ preset: p.name, intact: true, mode: p.mode });
      // Same circuit, same physics: compare every node voltage.
      expect(solveCircuit(parsed.file.elements).nodeV).toEqual(solveCircuit(store().elements).nodeV);
    }
  });

  it('loading an intact preset file restores its theory curve and time step', () => {
    store().loadPreset('RC charging');
    const text = toJSON(snapshot());
    store().loadPreset('Voltage divider');
    const parsed = parseFile(text);
    if (!parsed.ok) throw new Error(parsed.error);
    store().loadCircuit(parsed.file);
    expect(store()).toMatchObject({ presetName: 'RC charging', intact: true, mode: 'tran', dt: 1e-3 });
    expect(store().theory).not.toBeNull();
    expect(store().probes).toEqual([{ id: store().elements[3].id, q: 'V' }]);
  });

  it('an edited circuit loads as edited, with the automatic time step', () => {
    // Hand calc: RC with C = 1 uF has tau = 1 ms, so the automatic step is 10 us.
    store().loadPreset('RC charging');
    const c = store().elements[3];
    store().update(c.id, { value: 1e-6 });
    const parsed = parseFile(toJSON(snapshot()));
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.file.intact).toBe(false);
    store().loadPreset('Voltage divider');
    store().loadCircuit(parsed.file);
    expect(store().intact).toBe(false);
    expect(store().theory).toBeNull();
    expect(store().dt).toBeCloseTo(1e-5, 15);
  });

  it('suggests a file name from the preset', () => {
    store().loadPreset('Two loop (Kirchhoff)');
    expect(fileName(snapshot())).toBe('two-loop-kirchhoff.json');
  });
});

describe('bad files are rejected with a reason', () => {
  const reject = (text: string, reason: RegExp) => {
    const r = parseFile(text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(reason);
  };

  it('rejects things that are not circuit files', () => {
    reject('not json', /not valid JSON/);
    reject('[]', /not a Physics C Studio/);
    reject(JSON.stringify({ app: 'other' }), /not a Physics C Studio/);
    reject(JSON.stringify({ app: 'physics-c-studio', version: 2, elements: [] }), /version 2/);
    reject(JSON.stringify({ app: 'physics-c-studio', version: 1 }), /no list of parts/);
    reject('x'.repeat(MAX_FILE_CHARS + 1), /too large/);
  });

  it('rejects bad parts', () => {
    reject(withPart({ type: 'Z' }), /unknown type/);
    reject(withPart({ value: 'nine' }), /not a number/);
    reject(withPart({ value: null }), /not a number/);
    reject(withPart({ a: [4.5, 6] }), /grid point/);
    reject(withPart({ a: [-1, 6] }), /off the board/);
    reject(withPart({ a: [999, 6] }), /off the board/);
    reject(withPart({ b: [4, 6] }), /same point/);
    reject(withPart({ id: '' }), /bad id/);
  });

  it('rejects repeated ids, non-positive resistors, and switches with no state', () => {
    store().loadPreset('RC charging');
    const f = toFile(snapshot()) as unknown as { elements: Record<string, unknown>[] };
    const dup = structuredClone(f);
    dup.elements[1].id = dup.elements[0].id;
    reject(JSON.stringify(dup), /repeats the id/);
    const neg = structuredClone(f);
    neg.elements[2].value = -1000;
    reject(JSON.stringify(neg), /greater than zero/);
    const sw = structuredClone(f);
    delete sw.elements[1].closed;
    reject(JSON.stringify(sw), /open or closed/);
  });

  it('drops unknown fields instead of keeping them', () => {
    const r = parseFile(withPart({ onclick: 'alert(1)', __proto__: { x: 1 } }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(Object.keys(r.file.elements[0]).sort()).toEqual(['a', 'b', 'id', 'type', 'value']);
  });
});

describe('loading hostile or stale files safely', () => {
  it('ids like __proto__ and constructor load and run, because every part gets a fresh id', () => {
    // Found in review: '__proto__' as an object key returned Object.prototype as a label.
    store().loadPreset('Voltage divider');
    const f = toFile(snapshot()) as unknown as { elements: Record<string, unknown>[] };
    f.elements[2].id = '__proto__'; // R1
    f.elements[3].id = 'constructor'; // R2
    f.elements[1].id = 'toString'; // a wire
    const parsed = parseFile(JSON.stringify(f));
    if (!parsed.ok) throw new Error(parsed.error);
    store().loadCircuit(parsed.file);
    const ids = store().elements.map((e) => e.id);
    expect(ids).not.toContain('__proto__');
    expect(ids).not.toContain('constructor');
    expect(new Set(ids).size).toBe(ids.length);
    const labels = labelsFor(store().elements);
    for (const v of Object.values(labels)) expect(typeof v).toBe('string');
    // Physics still right: R2 reads 6 V (9 V x 2k / 3k).
    const r2 = store().elements[3];
    expect(readingsFor(r2, solveCircuit(store().elements)).voltage).toBe('6 V');
  });

  it('a file that claims to be an unedited preset but is not loads as edited', () => {
    // RC charging with C changed to 1 uF but "intact": true. The preset's theory (tau = 0.1 s)
    // and step (1 ms) would be wrong for tau = 1 ms, so neither may be used.
    store().loadPreset('RC charging');
    const f = toFile(snapshot()) as unknown as { elements: Record<string, unknown>[]; intact: boolean };
    f.elements[3].value = 1e-6;
    expect(f.intact).toBe(true);
    const parsed = parseFile(JSON.stringify(f));
    if (!parsed.ok) throw new Error(parsed.error);
    store().loadCircuit(parsed.file);
    expect(store().intact).toBe(false);
    expect(store().theory).toBeNull();
    expect(store().dt).toBeCloseTo(1e-5, 15);
  });

  it('refuses files with more parts than the board can solve quickly', () => {
    const many = Array.from({ length: MAX_PARTS + 1 }, (_, k) => ({
      id: `w${k}`,
      type: 'W',
      a: [k % 28, 0],
      b: [k % 28, 1],
      value: 0,
    }));
    const r = parseFile(JSON.stringify({ app: 'physics-c-studio', version: 1, mode: 'dc', elements: many }));
    expect(r.ok).toBe(false);
  });
});

describe('autosave', () => {
  class FakeStorage implements StorageLike {
    data = new Map<string, string>();
    getItem(k: string) {
      return this.data.get(k) ?? null;
    }
    setItem(k: string, v: string) {
      this.data.set(k, v);
    }
  }
  beforeEach(() => store().loadPreset('Series and parallel'));

  it('saves the board and restores it', () => {
    const storage = new FakeStorage();
    expect(saveBoard(storage, snapshot())).toBe(true);
    expect(loadBoard(storage)?.elements).toEqual(store().elements);
  });

  it('returns nothing for missing, empty, or corrupted storage', () => {
    expect(loadBoard(null)).toBeNull();
    expect(loadBoard(new FakeStorage())).toBeNull();
    const bad = new FakeStorage();
    bad.setItem(AUTOSAVE_KEY, '{"app":"physics-c-studio","version":1,"elements":[{"id":"x"}]}');
    expect(loadBoard(bad)).toBeNull();
  });

  it('never throws when storage itself throws', () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(saveBoard(broken, snapshot())).toBe(false);
    expect(loadBoard(broken)).toBeNull();
  });
});
