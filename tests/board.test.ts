import { beforeEach, describe, expect, it } from 'vitest';
import { solveCircuit } from '../src/sim/solver';
import type { CircuitElement } from '../src/sim/types';
import { wireCurrents } from '../src/sim/wires';
import {
  advancePhase,
  boardReading,
  dotOffsets,
  dotSpeed,
  DOT_MAX_SPEED,
  DOT_SPACING,
  MAX_SOLVES_PER_FRAME,
  stepsForFrame,
  labelsFor,
  makeElement,
  readingsFor,
  rotated,
  snap,
  translated,
  voltageColor,
  withEndpoint,
  GRID,
  BOARD_W,
} from '../src/board/boardModel';
import { useCircuitStore } from '../src/store/circuitStore';

const store = () => useCircuitStore.getState();
const solve = () => solveCircuit(store().elements, { mode: 'dc' });
const findAt = (type: CircuitElement['type'], a: [number, number], b: [number, number]) =>
  store().elements.find(
    (e) => e.type === type && e.a[0] === a[0] && e.a[1] === a[1] && e.b[0] === b[0] && e.b[1] === b[1],
  )!;

beforeEach(() => {
  store().loadPreset('Voltage divider');
  store().setTool('select');
});

describe('presets show the right numbers in the inspector', () => {
  it('voltage divider: R2 reads 6 V, 3 mA, 18 mW', () => {
    // Hand calc: I = 9 / 3k = 3 mA. V(R2) = 3 mA * 2k = 6 V. P = 6 * 0.003 = 18 mW.
    const r2 = findAt('R', [10, 10], [10, 14]);
    const r = readingsFor(r2, solve());
    expect(r).toEqual({ voltage: '6 V', current: '3 mA', power: '18 mW absorbed' });
  });

  it('voltage divider: battery supplies 27 mW', () => {
    const v = store().elements.find((e) => e.type === 'V')!;
    expect(readingsFor(v, solve()).power).toBe('27 mW supplied');
  });

  it('two loop Kirchhoff: middle resistor reads 90/13 V', () => {
    // Hand calc: (12 - V)/2 + (6 - V)/4 = V/3  ->  V = 90/13 = 6.923 V, I = V/3 = 2.308 A.
    store().loadPreset('Two loop (Kirchhoff)');
    const r3 = findAt('R', [12, 6], [12, 14]);
    const r = readingsFor(r3, solve());
    expect(r.voltage).toBe('6.92 V');
    expect(r.current).toBe('2.31 A');
    // 2 ohm (a = left): I = (12 - 90/13)/2 = 33/13 = 2.538 A.
    // 4 ohm (a = middle node): I = (90/13 - 6)/4 = 3/13 = 0.2308 A, flowing into the 6 V battery's + side.
    // Junction check: 33/13 = 30/13 + 3/13.
    expect(readingsFor(findAt('R', [6, 6], [12, 6]), solve()).current).toBe('2.54 A');
    expect(readingsFor(findAt('R', [12, 6], [18, 6]), solve()).current).toBe('231 mA');
  });

  it('every preset loads and solves without error', async () => {
    const { PRESETS } = await import('../src/sim/presets');
    for (const p of PRESETS) {
      store().loadPreset(p.name);
      expect(solve().ok, p.name).toBe(true);
    }
  });
});

describe('board editing through the store', () => {
  it('opening a preset or a file goes back to the Select tool', () => {
    store().setTool('AM');
    store().loadPreset('Two loop (Kirchhoff)');
    expect(store().tool).toBe('select');
    store().setTool('R');
    const file = { preset: null, intact: false, mode: 'dc' as const, elements: store().elements };
    store().loadCircuit(file as never);
    expect(store().tool).toBe('select');
  });

  it('places a two click part with default value and selects it', () => {
    store().loadPreset('Blank board');
    store().setTool('R');
    store().placeAt([2, 2]);
    expect(store().pendingStart).toEqual([2, 2]);
    store().placeAt([2, 2]); // same point is ignored
    expect(store().elements).toHaveLength(0);
    store().placeAt([6, 2]);
    const [r] = store().elements;
    expect(r).toMatchObject({ type: 'R', a: [2, 2], b: [6, 2], value: 1000 });
    expect(store().selectedId).toBe(r.id);
    expect(store().pendingStart).toBeNull();
  });

  it('places ground with one click', () => {
    store().loadPreset('Blank board');
    store().setTool('GND');
    store().placeAt([3, 3]);
    expect(store().elements[0]).toMatchObject({ type: 'GND', a: [3, 3], b: [3, 3] });
  });

  it('builds a working divider from scratch', () => {
    // Hand calc: 10 V across 1k + 1k, midpoint 5 V.
    store().loadPreset('Blank board');
    const s = store();
    s.setTool('V');
    s.placeAt([2, 2]);
    s.placeAt([2, 8]);
    s.setTool('R');
    s.placeAt([2, 2]);
    s.placeAt([8, 2]);
    s.placeAt([8, 2]);
    s.placeAt([8, 8]);
    s.setTool('W');
    s.placeAt([8, 8]);
    s.placeAt([2, 8]);
    s.setTool('GND');
    s.placeAt([2, 8]);
    const v = store().elements.find((e) => e.type === 'V')!;
    store().update(v.id, { value: 10 });
    expect(solve().nodeV['8,2']).toBeCloseTo(5, 6);
  });

  it('edits, toggles, rotates, and deletes', () => {
    store().loadPreset('RC charging');
    const sw = store().elements.find((e) => e.type === 'SW')!;
    store().toggleSwitch(sw.id);
    expect(store().elements.find((e) => e.id === sw.id)!.closed).toBe(false);

    const r = store().elements.find((e) => e.type === 'R')!;
    store().update(r.id, { value: 4700 });
    expect(store().elements.find((e) => e.id === r.id)!.value).toBe(4700);

    store().select(r.id);
    store().remove(r.id);
    expect(store().elements.some((e) => e.id === r.id)).toBe(false);
    expect(store().selectedId).toBeNull();
  });

  it('dragging an endpoint rewires the part', () => {
    const r1 = findAt('R', [10, 6], [10, 10]);
    store().moveEndpoint(r1.id, 'b', [12, 10]);
    expect(store().elements.find((e) => e.id === r1.id)!.b).toEqual([12, 10]);
  });
});

describe('board geometry', () => {
  const r = makeElement('x', 'R', [4, 4], [8, 4]);

  it('rotates 90 degrees clockwise about the a end', () => {
    expect(rotated(r)).toMatchObject({ a: [4, 4], b: [4, 8] });
    expect(rotated(rotated(rotated(rotated(r))))).toMatchObject({ a: [4, 4], b: [8, 4] });
  });

  it('shifts a rotated part back onto the board', () => {
    const edge = makeElement('y', 'R', [1, 1], [1, 5]); // rotating sends b to (-3, 1)
    expect(rotated(edge)).toMatchObject({ a: [4, 1], b: [0, 1] });
  });

  it('refuses a zero length endpoint drag and off board moves', () => {
    expect(withEndpoint(r, 'b', [4, 4])).toBe(r);
    expect(translated(r, BOARD_W, 0)).toBe(r);
    expect(translated(r, 1, 2)).toMatchObject({ a: [5, 6], b: [9, 6] });
  });

  it('snaps pixels to the nearest grid point and clamps to the board', () => {
    expect(snap(GRID * 2.4, GRID * 3.6)).toEqual([2, 4]);
    expect(snap(-100, 99999)).toEqual([0, 18]);
  });

  it('labels parts by type in placement order', () => {
    const els = [
      makeElement('1', 'R', [0, 0], [1, 0]),
      makeElement('2', 'W', [0, 0], [1, 0]),
      makeElement('3', 'R', [0, 0], [1, 0]),
      makeElement('4', 'SW', [0, 0], [1, 0]),
    ];
    expect(labelsFor(els)).toEqual({ '1': 'R1', '3': 'R2', '4': 'S1' });
  });

  it('colors 0 V gray and the top voltage red', () => {
    expect(voltageColor(0, 9, 0)).toBe('rgb(100, 116, 139)');
    expect(voltageColor(9, 9, 0)).toBe('rgb(220, 38, 38)');
    expect(voltageColor(-5, 9, -5)).toBe('rgb(37, 99, 235)');
  });

  it('shows meter readings on the board', () => {
    // Hand calc: ammeter in series with 9 V across 1k + 2k reads 3 mA; voltmeter across R2 reads 6 V.
    store().loadPreset('Voltage divider');
    const wire = findAt('W', [4, 6], [10, 6]);
    store().remove(wire.id);
    store().setTool('AM');
    store().placeAt([4, 6]);
    store().placeAt([10, 6]);
    store().setTool('VM');
    store().placeAt([12, 10]);
    store().placeAt([12, 14]);
    store().setTool('W');
    store().placeAt([10, 10]);
    store().placeAt([12, 10]);
    store().placeAt([10, 14]);
    store().placeAt([12, 14]);
    const res = solve();
    const am = store().elements.find((e) => e.type === 'AM')!;
    const vm = store().elements.find((e) => e.type === 'VM')!;
    expect(boardReading(am, res)).toBe('3 mA');
    expect(boardReading(vm, res)).toBe('6 V');
  });
});

describe('inspector shows wire and switch currents', () => {
  it('voltage divider top wire reads 3 mA with no voltage across it', () => {
    // Hand calc: 9 V / 3k = 3 mA through the wire; an ideal wire has 0 V across it.
    const wire = findAt('W', [4, 6], [10, 6]);
    const res = solve();
    expect(readingsFor(wire, res, wireCurrents(store().elements, res))).toEqual({
      voltage: '0 V',
      current: '3 mA',
      power: '—',
    });
  });

  it('closed switch in the DC RL circuit reads 50 mA', () => {
    // Hand calc: in DC the inductor is a short, so I = 5 V / 100 ohm = 50 mA.
    store().loadPreset('RL circuit');
    const sw = store().elements.find((e) => e.type === 'SW')!;
    const res = solve();
    expect(readingsFor(sw, res, wireCurrents(store().elements, res)).current).toBe('50 mA');
  });
});

describe('current dots', () => {
  it('speed is proportional to current, signed by direction, and zero when negligible', () => {
    expect(dotSpeed(0.006, 0.006)).toBe(DOT_MAX_SPEED);
    expect(dotSpeed(0.003, 0.006)).toBeCloseTo(DOT_MAX_SPEED / 2, 12);
    expect(dotSpeed(-0.003, 0.006)).toBeCloseTo(-DOT_MAX_SPEED / 2, 12);
    expect(dotSpeed(1e-7, 0.006)).toBe(0); // below 1/1000 of the largest current
    expect(dotSpeed(null, 0.006)).toBe(0);
    expect(dotSpeed(0.001, 0)).toBe(0);
  });

  it('positive current moves dots from the a end toward the b end, negative the other way', () => {
    expect(advancePhase(2, 10, 0.5)).toBeCloseTo(7, 12);
    expect(advancePhase(2, -10, 0.1)).toBeCloseTo(1, 12);
    // Wraps into [0, spacing)
    expect(advancePhase(DOT_SPACING - 1, 10, 0.2)).toBeCloseTo(1, 12);
    expect(advancePhase(1, -10, 0.2)).toBeCloseTo(DOT_SPACING - 1, 12);
  });

  it('places dots every DOT_SPACING pixels from the phase along the part', () => {
    expect(dotOffsets(5, 60)).toEqual([5, 5 + DOT_SPACING, 5 + 2 * DOT_SPACING, 5 + 3 * DOT_SPACING].filter((s) => s < 60));
    expect(dotOffsets(0, 0)).toEqual([]);
  });

  it('dots on a divider: battery, wires, and resistors all carry 3 mA, so all move at full speed', () => {
    const res = solve();
    const w = wireCurrents(store().elements, res);
    const speeds = store()
      .elements.filter((e) => e.type !== 'GND')
      .map((e) => Math.abs(dotSpeed(res.elI[e.id] ?? w[e.id], 0.003)));
    for (const v of speeds) expect(v).toBeCloseTo(DOT_MAX_SPEED, 6);
  });
});

describe('playback speed', () => {
  it('1x runs 60 steps per second of wall time, 0.25x runs 15, 10x runs 600', () => {
    expect(stepsForFrame(0, 1000, 1, 60)).toEqual({ n: 60, owed: 0 });
    expect(stepsForFrame(0, 1000, 0.25, 60)).toEqual({ n: 15, owed: 0 });
    expect(stepsForFrame(0, 100, 10, 60)).toEqual({ n: 60, owed: 0 });
  });

  it('caps solver work per frame, not displayed steps, so heavy substepping cannot stall', () => {
    // 4 substeps: 1600 / 4 = 400 steps per frame. 64 substeps: 1600 / 64 = 25 steps per frame.
    expect(stepsForFrame(0, 10_000, 10, 60, 4).n).toBe(MAX_SOLVES_PER_FRAME / 4);
    expect(stepsForFrame(0, 10_000, 10, 60, 64).n).toBe(25);
  });

  it('carries fractional steps between frames and caps the carried debt at one step', () => {
    const a = stepsForFrame(0, 10, 1, 60); // 0.6 steps
    expect(a.n).toBe(0);
    expect(a.owed).toBeCloseTo(0.6, 12);
    const b = stepsForFrame(a.owed, 10, 1, 60); // 1.2 steps
    expect(b.n).toBe(1);
    expect(b.owed).toBeCloseTo(0.2, 12);
    expect(stepsForFrame(0, 10_000, 10, 60).owed).toBe(1);
  });

  it('the store clock advances dt per step', () => {
    store().loadPreset('RC charging');
    store().advance(stepsForFrame(0, 1000, 1, 60).n);
    expect(store().sim.t).toBeCloseTo(0.06, 12);
  });
});
