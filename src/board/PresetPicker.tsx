import { PRESETS } from '../sim/presets';
import { useCircuitStore } from '../store/circuitStore';
import { FileControls } from './FileControls';

export function PresetPicker() {
  const presetName = useCircuitStore((s) => s.presetName);
  const presetNote = useCircuitStore((s) => s.presetNote);
  const loadPreset = useCircuitStore((s) => s.loadPreset);
  const known = PRESETS.some((p) => p.name === presetName);

  return (
    <section className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 text-sm">
      <label className="block space-y-1">
        <span className="font-semibold">Preset</span>
        <select
          value={known ? presetName : ''}
          onChange={(e) => e.target.value && loadPreset(e.target.value)}
          className="w-full rounded border border-slate-300 px-2 py-1"
        >
          {!known && <option value="">Custom circuit</option>}
          {PRESETS.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <p className="text-slate-600">{presetNote}</p>
      <FileControls />
    </section>
  );
}
