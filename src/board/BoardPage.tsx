import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { PRESETS } from '../sim/presets';
import { useCircuitStore } from '../store/circuitStore';
import { CircuitBoard } from './CircuitBoard';
import { Inspector } from './Inspector';
import { PresetPicker } from './PresetPicker';
import { Toolbar } from './Toolbar';
import { useSolution } from './useSolution';
import { useSimLoop } from './useSimLoop';
import { SimControls } from './SimControls';
import { Scope } from './Scope';
import { ErrorBanner } from './ErrorBanner';
import { PredictBar } from './PredictBar';
import { AUTOSAVE_DELAY_MS, browserStorage, saveBoard } from './autosave';
import { SHORTCUTS } from './shortcuts';

/** Keys typed into form fields should not edit the board. */
const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

function useBoardKeys(onHelp: () => void, helpOpen: boolean) {
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (isTyping(ev.target) || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      // While a dialog (such as "replace your circuit?") is open, keys belong to it.
      if (document.querySelector('[role="alertdialog"]')) return;
      const s = useCircuitStore.getState();
      if (ev.key === 'Escape' && helpOpen) {
        onHelp();
      } else if (ev.key === 'Escape') {
        if (s.pendingStart) s.cancelPlacement();
        else if (s.tool !== 'select') s.setTool('select');
        else s.select(null);
      } else if ((ev.key === 'Delete' || ev.key === 'Backspace') && s.selectedId) {
        ev.preventDefault();
        s.remove(s.selectedId);
      } else if ((ev.key === 'r' || ev.key === 'R') && s.selectedId) {
        s.rotate(s.selectedId);
      } else if (ev.key === ' ' && s.mode === 'tran' && !ev.repeat && !(ev.target instanceof HTMLButtonElement)) {
        // Space on a focused button presses that button instead.
        ev.preventDefault();
        if (s.running) s.pause();
        else s.play();
      } else if (ev.key === '.' && s.mode === 'tran' && !s.running) {
        s.advance(1);
      } else if (ev.key === '0' && s.mode === 'tran') {
        s.resetSim();
      } else if (ev.key === '?') {
        onHelp();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onHelp, helpOpen]);
}

/** Save the board to browser storage shortly after it changes, and once more on leaving. */
function useAutosave() {
  useEffect(() => {
    const storage = browserStorage();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const flush = () => {
      timer = null;
      const s = useCircuitStore.getState();
      s.setAutosaveOk(
        saveBoard(storage, { elements: s.elements, mode: s.mode, presetName: s.presetName, intact: s.intact }),
      );
    };
    const unsubscribe = useCircuitStore.subscribe((s, prev) => {
      if (s.elements === prev.elements && s.mode === prev.mode && s.presetName === prev.presetName && s.intact === prev.intact) {
        return;
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, AUTOSAVE_DELAY_MS);
    });
    const onHide = () => timer && flush();
    window.addEventListener('pagehide', onHide);
    return () => {
      unsubscribe();
      window.removeEventListener('pagehide', onHide);
      if (timer) {
        clearTimeout(timer);
        flush();
      }
    };
  }, []);
}

/**
 * A study page links here with ?preset=<name>. The preset loads at once unless the board holds a
 * circuit of the student's own, since loading replaces it (and the autosave) with no undo; then
 * this returns the name to ask about. Either way the parameter is dropped once it is settled.
 */
function usePresetParam() {
  const [params, setParams] = useSearchParams();
  const name = params.get('preset');
  const valid = name !== null && PRESETS.some((p) => p.name === name);
  // Decide once, when the name arrives. Later edits must not trigger the load by themselves.
  const [seen, setSeen] = useState<string | null>(null);
  const [ask, setAsk] = useState(false);
  if (name !== seen) {
    const s = useCircuitStore.getState();
    setSeen(name);
    setAsk(valid && !s.intact && s.elements.length > 0);
  }
  useEffect(() => {
    if (name === null) return;
    if (ask) {
      // Replacing the whole board some other way (the picker, a file) answers the question.
      return useCircuitStore.subscribe((s, prev) => {
        if (s.sim !== prev.sim) setParams({}, { replace: true });
      });
    }
    if (valid) useCircuitStore.getState().loadPreset(name);
    setParams({}, { replace: true });
  }, [name, valid, ask, setParams]);
  return {
    ask: ask ? name : null,
    accept: () => {
      if (valid) useCircuitStore.getState().loadPreset(name);
      setParams({}, { replace: true });
    },
    decline: () => setParams({}, { replace: true }),
  };
}

function ShortcutHelp({ onClose }: { onClose: () => void }) {
  return (
    <section aria-label="Keyboard shortcuts" className="rounded-lg border border-slate-200 bg-white p-3 text-sm" data-testid="shortcut-help">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Keyboard shortcuts</h2>
        <button type="button" onClick={onClose} className="text-blue-700 underline">
          Close
        </button>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {SHORTCUTS.map(([key, action]) => (
          <div key={key} className="contents">
            <dt>
              <kbd className="rounded border border-slate-300 bg-slate-50 px-1.5 font-mono text-xs">{key}</kbd>
            </dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function BoardPage() {
  const [help, setHelp] = useState(false);
  const [big, setBig] = useState(false);
  const toggleHelp = useCallback(() => setHelp((h) => !h), []);
  useBoardKeys(toggleHelp, help);
  useSimLoop();
  // Autosave subscribes before the preset loads, so the loaded preset is saved too.
  useAutosave();
  const preset = usePresetParam();
  const { problems } = useSolution();

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-xl font-semibold">Circuit Board</h1>
        <span className="text-xs text-slate-500">
          Wires colored by voltage (gray 0 V, red high) · dots follow current ·{' '}
          <button type="button" onClick={toggleHelp} className="text-blue-700 underline" aria-expanded={help}>
            Shortcuts (?)
          </button>
        </span>
      </div>
      {help && <ShortcutHelp onClose={toggleHelp} />}
      {preset.ask && (
        <div
          role="alertdialog"
          aria-label="Replace your circuit?"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900"
        >
          <span className="flex-1">
            Open the “{preset.ask}” preset? It replaces the circuit on your board. Save yours first if you want to keep it.
          </span>
          <button type="button" onClick={preset.accept} className="rounded bg-blue-700 px-3 py-1 text-white hover:bg-blue-800">
            Open preset
          </button>
          <button type="button" onClick={preset.decline} className="rounded border border-blue-300 bg-white px-3 py-1 hover:bg-blue-100">
            Keep my circuit
          </button>
        </div>
      )}
      <Toolbar />
      <SimControls />
      <PredictBar />
      <ErrorBanner problems={problems} />
      <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0 space-y-4">
          <div className={big ? 'overflow-x-auto' : ''} data-testid="board-frame">
            <CircuitBoard big={big} />
          </div>
          <button type="button" onClick={() => setBig(!big)} aria-pressed={big} className={`text-sm text-blue-700 underline ${big ? '' : 'lg:hidden'}`}>
            {big ? 'Fit the board to the screen' : 'Bigger board (scroll sideways)'}
          </button>
          <Scope />
        </div>
        <div className="space-y-4">
          <Inspector />
          <PresetPicker />
        </div>
      </div>
    </div>
  );
}
