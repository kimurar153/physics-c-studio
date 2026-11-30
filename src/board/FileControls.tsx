import { useRef, useState } from 'react';
import { useCircuitStore } from '../store/circuitStore';
import { fileName, MAX_FILE_CHARS, parseFile, toJSON } from './circuitFile';

const btn = 'rounded border border-slate-300 bg-white px-3 py-1 text-sm hover:bg-slate-100';

/** Save the board as a JSON file, or load one. */
export function FileControls() {
  const loadCircuit = useCircuitStore((s) => s.loadCircuit);
  const autosaveOk = useCircuitStore((s) => s.autosaveOk);
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const save = () => {
    const s = useCircuitStore.getState();
    const snapshot = { elements: s.elements, mode: s.mode, presetName: s.presetName, intact: s.intact };
    const blob = new Blob([toJSON(snapshot)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName(snapshot);
    a.click();
    // Revoking at once can cancel the download in some browsers, so wait a moment.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({ tone: 'ok', text: `Saved ${a.download}.` });
  };

  const load = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_FILE_CHARS) {
      setMessage({ tone: 'error', text: 'That file is too large to be a circuit.' });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage({ tone: 'error', text: `Could not read ${file.name}.` });
      return;
    }
    const parsed = parseFile(text);
    if (!parsed.ok) {
      setMessage({ tone: 'error', text: `Could not load ${file.name}: ${parsed.error}` });
      return;
    }
    loadCircuit(parsed.file);
    setMessage({ tone: 'ok', text: `Loaded ${file.name}.` });
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button type="button" className={btn} onClick={save}>
          Save
        </button>
        <button type="button" className={btn} onClick={() => inputRef.current?.click()}>
          Load…
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          data-testid="load-file"
          onChange={(e) => {
            void load(e.target.files?.[0]);
            e.target.value = ''; // allow loading the same file again
          }}
        />
      </div>
      {message && (
        <p role="status" className={`text-xs ${message.tone === 'error' ? 'text-red-700' : 'text-slate-500'}`}>
          {message.text}
        </p>
      )}
      {autosaveOk ? (
        <p className="text-xs text-slate-400">Your board is also saved in this browser automatically.</p>
      ) : (
        <p className="text-xs text-amber-700" role="status">
          This browser is not letting the board save automatically (private window or storage full). Use Save to keep
          your work.
        </p>
      )}
    </div>
  );
}
