import { create } from 'zustand';
import type { CircuitElement, Point, SolveMode } from '../sim/types';
import { newId, PRESETS, type Preset } from '../sim/presets';
import { MAX_PROBES, sameProbe, Simulation, type Probe } from '../sim/simulation';
import { autoDt, autoSubsteps } from '../sim/timestep';
import { makeElement, rotated, translated, withEndpoint, type Tool } from '../board/boardModel';
import { browserStorage, loadBoard } from '../board/autosave';
import type { CircuitFile } from '../board/circuitFile';
import { predictionKey } from '../board/predict';

/** Speed multipliers. 1x is 60 displayed steps per second. */
export const SPEEDS = [0.25, 0.5, 1, 2, 4, 10] as const;
export const STEPS_PER_SECOND_AT_1X = 60;

interface CircuitState {
  elements: CircuitElement[];
  selectedId: string | null;
  tool: Tool;
  /** First click of a two click placement. */
  pendingStart: Point | null;
  presetName: string;
  presetNote: string;
  /** The loaded preset's theory curve, if any. */
  theory: Preset['theory'] | null;
  /** True until the board is edited after loading a preset. The theory curve only applies then. */
  intact: boolean;

  mode: SolveMode;
  /** Displayed time step: the preset's while it is unedited, otherwise chosen by autoDt. */
  dt: number;
  running: boolean;
  speed: number;
  probes: Probe[];
  /** Mutable simulation. Components re-render on simTick, not on its internals. */
  sim: Simulation;
  simTick: number;

  loadPreset: (name: string) => void;
  setTool: (tool: Tool) => void;
  /** Handle a click on a grid point while a part tool is active. */
  placeAt: (p: Point) => void;
  cancelPlacement: () => void;
  select: (id: string | null) => void;
  update: (id: string, patch: Partial<CircuitElement>) => void;
  remove: (id: string) => void;
  rotate: (id: string) => void;
  moveEndpoint: (id: string, end: 'a' | 'b', p: Point) => void;
  moveBy: (id: string, dx: number, dy: number) => void;
  toggleSwitch: (id: string) => void;

  setMode: (mode: SolveMode) => void;
  play: () => void;
  pause: () => void;
  /** Advance n displayed steps (used by the animation loop and the Step button). */
  advance: (n: number) => void;
  resetSim: () => void;
  setSpeed: (speed: number) => void;
  addProbe: (probe: Probe) => void;
  removeProbe: (probe: Probe) => void;

  /** Predict mode: readings stay hidden until the student predicts them. */
  predictMode: boolean;
  /** Show every reading even in predict mode. */
  revealAll: boolean;
  /**
   * True once Reveal all has been used for the current circuit. Predicting is then closed until
   * the circuit or mode changes or the clock is reset, so revealed answers cannot be typed back in
   * for points. Turning predict mode off and on also starts a fresh session (and score), since
   * with it off every reading is visible anyway.
   */
  revealedThisRound: boolean;
  /** Submitted predictions, keyed by predictionKey(id, q). Cleared whenever the circuit changes. */
  predictions: Record<string, Prediction>;
  setPredictMode: (on: boolean) => void;
  setRevealAll: (on: boolean) => void;
  submitPrediction: (id: string, q: Probe['q'], predicted: number, actual: number, t: number | null) => void;
  /** False when the last autosave could not be written (private mode, storage full). */
  autosaveOk: boolean;
  setAutosaveOk: (ok: boolean) => void;

  /** Replace the board with a saved or loaded circuit. */
  loadCircuit: (file: CircuitFile) => void;
}

const DEFAULT_PRESET = 'Voltage divider';

export interface Prediction {
  predicted: number;
  /** The solver's value when the prediction was checked. */
  actual: number;
  /** Simulated time of the check in Time mode, null in DC. */
  t: number | null;
}

/** Same circuit as the preset builds, comparing every field that matters except ids. */
function matchesPreset(elements: CircuitElement[], preset: Preset): boolean {
  const built = preset.build();
  if (built.length !== elements.length) return false;
  return built.every((b, k) => {
    const e = elements[k];
    return (
      e.type === b.type &&
      e.a[0] === b.a[0] &&
      e.a[1] === b.a[1] &&
      e.b[0] === b.b[0] &&
      e.b[1] === b.b[1] &&
      e.value === b.value &&
      (e.closed ?? null) === (b.closed ?? null) &&
      (e.rated ?? null) === (b.rated ?? null)
    );
  });
}

const mapOne = (els: CircuitElement[], id: string, f: (e: CircuitElement) => CircuitElement) =>
  els.map((e) => (e.id === id ? f(e) : e));

export const useCircuitStore = create<CircuitState>()((set, get) => {
  // A new circuit always opens with Select, so a leftover part tool cannot add parts by accident.
  const presetState = (name: string) => {
    const preset = PRESETS.find((p) => p.name === name) ?? PRESETS[0];
    const elements = preset.build();
    const theory = preset.theory ?? null;
    const probes: Probe[] = theory ? [{ id: elements[theory.part].id, q: theory.quantity }] : [];
    const sim = new Simulation(preset.dt);
    sim.setDt(preset.dt, preset.substeps);
    sim.setProbes(probes);
    return {
      elements,
      tool: 'select' as Tool,
      selectedId: null,
      pendingStart: null,
      presetName: preset.name,
      presetNote: preset.note,
      theory,
      intact: true,
      mode: preset.mode,
      dt: preset.dt,
      running: false,
      probes,
      sim,
      simTick: 0,
      predictions: {},
      revealedThisRound: false,
    };
  };

  /** State for a circuit from a file or autosave. An intact preset keeps its theory curve and step. */
  const fileState = (file: CircuitFile) => {
    const preset = file.preset ? PRESETS.find((p) => p.name === file.preset) : undefined;
    // Ids come from outside the app, so every part gets a fresh one. Keys like "__proto__" would
    // otherwise misbehave as object keys. Probes and theory find parts by position, not id.
    const elements = file.elements.map((e) => ({ ...e, id: newId() }));
    // Trust "intact" only if the parts really are the preset's, so a theory curve never
    // describes a different circuit.
    const intact = file.intact && preset !== undefined && matchesPreset(elements, preset);
    const theory = intact ? (preset!.theory ?? null) : null;
    const probes: Probe[] = theory ? [{ id: elements[theory.part].id, q: theory.quantity }] : [];
    const dt = intact ? preset!.dt : autoDt(elements);
    const sim = new Simulation(dt);
    sim.setDt(dt, intact ? preset!.substeps : autoSubsteps(elements, dt));
    sim.setProbes(probes);
    return {
      elements,
      tool: 'select' as Tool,
      selectedId: null,
      pendingStart: null,
      presetName: preset?.name ?? '',
      presetNote: preset
        ? intact
          ? preset.note
          : `Edited from the ${preset.name} preset.`
        : 'A circuit loaded from a file.',
      theory,
      intact,
      mode: file.mode,
      dt,
      running: false,
      probes,
      sim,
      simTick: 0,
      predictions: {},
      revealedThisRound: false,
    };
  };

  const saved = loadBoard(browserStorage());

  /**
   * Apply an edit to the parts. Any edit means the preset's theory curve no longer applies, and
   * the preset's hand picked time step may no longer fit, so the step is chosen from the circuit.
   */
  const edit = (elements: CircuitElement[], extra: Partial<CircuitState> = {}) => {
    const dt = autoDt(elements);
    const substeps = autoSubsteps(elements, dt);
    const { sim } = get();
    if (dt !== sim.dt || substeps !== sim.substeps) sim.setDt(dt, substeps);
    // The answers change with the circuit, so old predictions no longer apply.
    set({ elements, intact: false, dt, predictions: {}, revealedThisRound: false, ...extra });
  };

  const bump = () => set((s) => ({ simTick: s.simTick + 1 }));

  return {
    ...(saved ? fileState(saved) : presetState(DEFAULT_PRESET)),
    speed: 1,
    predictMode: false,
    revealAll: false,
    revealedThisRound: false,
    autosaveOk: true,

    setAutosaveOk: (ok) => {
      if (get().autosaveOk !== ok) set({ autosaveOk: ok });
    },

    loadPreset: (name) => set(presetState(name)),

    loadCircuit: (file) => set(fileState(file)),

    setPredictMode: (on) => set({ predictMode: on, revealAll: false, predictions: {}, revealedThisRound: false }),

    setRevealAll: (on) => set(on ? { revealAll: true, revealedThisRound: true } : { revealAll: false }),

    submitPrediction: (id, q, predicted, actual, t) =>
      set((s) => {
        const key = predictionKey(id, q);
        if (key in s.predictions) return {}; // one try per part and quantity
        if (s.revealAll || s.revealedThisRound) return {}; // answers were shown
        return { predictions: { ...s.predictions, [key]: { predicted, actual, t } } };
      }),

    setTool: (tool) => set({ tool, pendingStart: null, selectedId: tool === 'select' ? get().selectedId : null }),

    placeAt: (p) => {
      const { tool, pendingStart, elements } = get();
      if (tool === 'select') return;
      if (tool === 'GND') {
        const el = makeElement(newId(), 'GND', p, p);
        edit([...elements, el], { selectedId: el.id });
        return;
      }
      if (!pendingStart) {
        set({ pendingStart: p });
        return;
      }
      if (pendingStart[0] === p[0] && pendingStart[1] === p[1]) return;
      const el = makeElement(newId(), tool, pendingStart, p);
      edit([...elements, el], { selectedId: el.id, pendingStart: null });
    },

    cancelPlacement: () => set({ pendingStart: null }),

    select: (id) => set({ selectedId: id }),

    update: (id, patch) => edit(mapOne(get().elements, id, (e) => ({ ...e, ...patch }))),

    remove: (id) => {
      const s = get();
      const probes = s.probes.filter((p) => p.id !== id);
      s.sim.setProbes(probes);
      edit(
        s.elements.filter((e) => e.id !== id),
        { selectedId: s.selectedId === id ? null : s.selectedId, probes },
      );
    },

    rotate: (id) => edit(mapOne(get().elements, id, rotated)),

    moveEndpoint: (id, end, p) => edit(mapOne(get().elements, id, (e) => withEndpoint(e, end, p))),

    moveBy: (id, dx, dy) => edit(mapOne(get().elements, id, (e) => translated(e, dx, dy))),

    toggleSwitch: (id) =>
      edit(mapOne(get().elements, id, (e) => (e.type === 'SW' ? { ...e, closed: !e.closed } : e))),

    setMode: (mode) => {
      const s = get();
      if (s.mode === mode) return;
      s.sim.reset(s.dt);
      // DC and Time mode give different answers, so old predictions no longer apply.
      set({ mode, running: false, predictions: {}, revealedThisRound: false });
      bump();
    },

    play: () => set({ running: get().mode === 'tran' }),

    pause: () => set({ running: false }),

    advance: (n) => {
      const s = get();
      if (s.mode !== 'tran' || n <= 0) return;
      s.sim.step(s.elements, n);
      if (s.sim.error) set({ running: false });
      bump();
    },

    resetSim: () => {
      const s = get();
      s.sim.reset(s.dt);
      set({ running: false, predictions: {}, revealedThisRound: false });
      bump();
    },

    setSpeed: (speed) => set({ speed }),

    addProbe: (probe) => {
      const s = get();
      if (s.probes.length >= MAX_PROBES || s.probes.some((p) => sameProbe(p, probe))) return;
      const probes = [...s.probes, probe];
      s.sim.setProbes(probes);
      set({ probes });
    },

    removeProbe: (probe) => {
      const s = get();
      const probes = s.probes.filter((p) => !sameProbe(p, probe));
      s.sim.setProbes(probes);
      set({ probes });
    },
  };
});
