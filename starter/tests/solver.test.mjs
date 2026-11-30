import { solveCircuit, emptyState } from '../src/sim/solver.js';
import { parseSI, fmtSI } from '../src/sim/units.js';
import { PRESETS } from '../src/sim/presets.js';

let failed = 0;
const near = (name, got, want, tol = 1e-3) => {
  const ok = Math.abs(got - want) <= tol * Math.max(1, Math.abs(want));
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${got}, want ${want}`);
  if (!ok) failed++;
};

const byName = (n) => PRESETS.find((p) => p.name === n).build();

// Voltage divider: 9 V across 1k + 2k, midpoint 6 V
{
  const els = byName('Voltage divider');
  const r = solveCircuit(els);
  near('divider midpoint', r.nodeV['10,10'], 6);
  const r1 = els.find((e) => e.type === 'R');
  near('divider current', r.elI[r1.id], 0.003);
}

// Series parallel: 12 V, 1k + (2k || 2k) = 2k, I = 6 mA
{
  const els = byName('Series and parallel');
  const r = solveCircuit(els);
  const v = els.find((e) => e.type === 'V');
  near('series parallel source current', -r.elI[v.id], 0.006);
}

// Kirchhoff two loop
{
  const els = byName('Two loop (Kirchhoff)');
  const r = solveCircuit(els);
  // node at (12,6): (12-V)/2 + (6-V)/4 = V/3  -> V = 90/13
  near('two loop middle node', r.nodeV['12,6'], 90 / 13);
}

// RC charging: after one tau, Vc = 5(1 - e^-1)
{
  const preset = PRESETS.find((p) => p.name === 'RC charging');
  const els = preset.build();
  const c = els.find((e) => e.type === 'C');
  const dt = 1e-5;
  let state = emptyState();
  let r;
  const steps = Math.round(0.1 / dt);
  for (let i = 0; i < steps; i++) {
    r = solveCircuit(els, { mode: 'tran', dt, state });
    state = r.newState;
  }
  near('RC Vc at t = tau', r.elV[c.id], 5 * (1 - Math.exp(-1)), 2e-3);
}

// RL: after one tau (1 ms), I = (5/100)(1 - e^-1)
{
  const els = PRESETS.find((p) => p.name === 'RL circuit').build();
  const l = els.find((e) => e.type === 'L');
  const dt = 1e-7;
  let state = emptyState();
  let r;
  for (let i = 0; i < Math.round(1e-3 / dt); i++) {
    r = solveCircuit(els, { mode: 'tran', dt, state });
    state = r.newState;
  }
  near('RL current at t = tau', r.elI[l.id], 0.05 * (1 - Math.exp(-1)), 2e-3);
}

// Shorted source is reported, not crashed
{
  const r = solveCircuit([{ id: 'v', type: 'V', a: [0, 0], b: [0, 2], value: 5 }, { id: 'w', type: 'W', a: [0, 0], b: [0, 2] }]);
  console.log(`${r.ok ? 'FAIL' : 'PASS'}  shorted source flagged`);
  if (r.ok) failed++;
}

near('parse 4.7k', parseSI('4.7k', 'Ω'), 4700);
near('parse 100uF', parseSI('100uF', 'F'), 1e-4);
near('parse 10m', parseSI('10m', 'H'), 0.01);
near('parse 5mA', parseSI('5mA', 'A'), 0.005);
near('parse 1meg', parseSI('1meg', 'Ω'), 1e6);
console.log(fmtSI(0.0063, 'A'), fmtSI(4700, 'Ω'), fmtSI(1e-4, 'F'));

if (failed) {
  console.log(`\n${failed} test(s) failed`);
  process.exit(1);
}
console.log('\nAll tests passed');
