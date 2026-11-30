# Physics C Studio: development notes

How the app is built, the decisions behind it, and its known limits. `PLANNING.md` has the
original plan and milestones.

## Project rules

1. Keep `src/sim` and every `src/sims/<name>/model.ts` free of React and Zustand, so the physics
   can be tested on its own in Node. ESLint enforces this.
2. The TypeScript solver in `src/sim` is a port of `starter/src/sim/solver.js`. Do not change its
   math. All starter tests must keep passing in Vitest.
3. Every physics feature gets a Vitest test that compares it to a hand calculation within 0.5%,
   with the hand calculation written in a comment next to the expected value.
4. Practice questions must be original. Never copy College Board questions; link to AP Central
   for released free response questions instead.
5. Before committing, run `npm test`, `npm run lint`, `npm run build`, and `npm run test:e2e`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm test` | Vitest, run once (`tests/**/*.test.ts`) |
| `npm run lint` | ESLint |
| `npm run build` | Type check (`tsc -b`) and production build to `dist/` |
| `npm run test:e2e` | Playwright smoke test (starts its own dev server on port 5174) |

## Design notes

- React 18 with React Router 7. React Router 8 requires React 19, so stay on 7 while the plan
  says React 18.
- Tailwind CSS 4 through `@tailwindcss/vite`. There is no tailwind.config file. `src/index.css`
  imports Tailwind.
- The router is created in `src/main.tsx`. `src/routes.tsx` only exports the route table, so
  tests can import it in Node.
- Vitest runs in the Node environment. Physics tests import from `src/sim` directly.
- Board editing logic that does not need React lives in `src/board/boardModel.ts` and is tested
  in `tests/board.test.ts`. The inspector and board labels use its `readingsFor` and
  `boardReading`, so tests check the exact strings students see.
- Playwright (`@playwright/test`) is installed. It launches the system Chrome with
  `channel: 'chrome'`, so no browser download is needed on this machine.
- Transient runs go through `src/sim/simulation.ts`. Each displayed step `dt` is 4 backward Euler
  substeps (`SUBSTEPS`). One substep left the RLC preset 0.8% off its analytic curve, which
  breaks the 0.5% rule. `Simulation.instant()` solves the board at the current moment from the
  stored state; the UI always displays that. Transient tests run presets through `Simulation`,
  the same path the board uses.
- Time step: an unedited preset uses its own `dt`. After any edit, the store sets
  `dt = autoDt(elements)` (`src/sim/timestep.ts`). That is about 1/100 of the circuit's fastest
  time scale: C·R_th, L/R_th, or √(LC), rounded down to 1, 2 or 5 × 10ⁿ. A fixed step was 6.6%
  off once a preset's C was changed, and it hid LC oscillation. R_th is measured with parts of
  the other type at their high-frequency state (inductors open when testing a capacitor,
  capacitors shorted when testing an inductor). Parts of the same type are tried both shorted and
  open, so capacitors in parallel and inductors in series still get a step. Flipping both types
  at once gave a fake R·C scale for a series RLC with small R, 10× to 100× too slow to watch.
  Circuits with both an L and a C also get more substeps (`autoSubsteps`, up to 64), because
  backward Euler damps LC oscillation by about π·ω·h per period; that keeps the loss under 0.5%
  for the first 10 periods.
- DC mode uses `solveSteady` (`src/sim/steady.ts`), not `solveCircuit` directly. A node reached
  only through capacitors has nothing but GMIN to set it in the plain solve, so series capacitors
  always read 2 : 1 (8 V and 4 V from 12 V) whatever their values. `solveSteady` sets such nodes by
  charge conservation, assuming the capacitors started uncharged. `solver.ts` is unchanged. Only
  the branch a stuck current source drives is left to the plain solve; the grounded group shields
  the branches beyond it.
- A preset may set `substeps` (LC oscillation uses 63, since nothing damps it).
- Interactives that are not circuits live in `src/sims/<name>/`: a React-free `model.ts` (exact
  solutions, tested in `tests/sims.test.ts` and `tests/mechanics.test.ts`) and a component. `src/sims/ids.ts` lists the ids,
  `SimView.tsx` loads them, and `/study/sims` shows them all. Electric fields use the 3D point
  charge law drawn as a flat slice, and say so. Mechanics sims use g = 9.8 m/s² (`G` in
  `constants.ts`); `plot.tsx` draws their small graphs; curves
  trace as the run plays (reference lines are drawn in full), and `kg()` in `view.ts` formats masses
  (fmtSI would write 500 g as "500 mkg"). Check new drawings with a screenshot: tests did
  not notice that a dipole's far-side field lines were missing. Chrome ignores `touch-action` on
  inline elements such as `<g>`, so drag points need `block touch-none`.
- Wire and closed switch currents come from `src/sim/wires.ts` (junction rule on a spanning
  tree), because MNA merges wire ends into one node. Drawn wires go into the tree before the
  hidden links between ground symbols.
- Error banners come from `src/sim/diagnose.ts`. It reads the circuit's connections and names
  the parts at fault: shorted source, batteries fighting, current source with no path,
  dangling end, island, no ground, battery across a capacitor (impulse), current sources in
  series, an inductor's current forced to jump or cut off (spark). Spark and forced fire only
  when the inductor has no conducting path; a large voltage across a real path is physics.
  "Forced" compares the inductor's stored current with the current the sources set, so it does
  not depend on the step size. The solver itself only reports "no unique solution".
- Unphysical readings (`src/sim/artifacts.ts`, `findArtifacts`), checked only while a problem in
  `UNBOUNDED_CODES` is present. Each mode uses the test that is provably right for it:
  - Time mode: a reading is flagged if it grows on a 10× finer step (`Simulation.finerInstant`),
    because i = C·V/h and V = L·di/h scale as 1/h while real readings converge. Growth must also
    imply a real jump (ΔI·h/C in volts, ΔV·h/L in amps), so round-off near zero is not flagged.
  - DC: a reading is flagged if it is more than 10× past the DC limits in `src/sim/bounds.ts`:
    I ≤ ΣI + ΣV·Σ(1/R) and V ≤ ΣV + ΣI·ΣR, which hold by superposition when capacitors are open
    and inductors are wires.
  - Both modes: nodes that a stuck current source drives but that have no conducting path to
    ground (current sources left out) sit near I/GMIN whatever the step. They come from the
    wiring (`stuckPoints`). Every part touching one has its voltage flagged, and the board leaves
    those nodes out of the wire color scale (`artifacts.nodes`). The stuck source's own voltage is
    always flagged.

  Flagged readings show as "not a real value"; everything else, even 2 MV, shows as a number.
  Don't use part-value limits in Time mode. Stored energy (a battery turned down after charging),
  ramps (a battery across an inductor), and switch pumping exceed any such limit. Fixed size
  cutoffs fail both ways too: they hid real large values and missed a 1 nA stuck source at 1 kV.
  Known limitation (Time): `instant()` gets a capacitor's current from C·ΔV/h, and an inductor's
  voltage from L·Δi/h. When time constants on one board are far apart, the step follows the fast
  one and Δ is mostly round-off. Once the slow part has nearly settled, its reading breaks the 0.5%
  rule from ratios of about 10³ to 10⁴, reaches several percent at 10⁵, and can read 0 at 10⁶. A
  resistor in series with it reads correctly; one in parallel shares the error.
  Known limitation (DC): a stuck current source joined by a capacitor to a live circuit leaks part
  of its current through the GMIN terms, so a resistor there can show a current that is not real.
  The `noPath` banner shows, but that resistor is not flagged.
  Known limitation: when GMIN outweighs an inductor's h/L (time constants about 10⁷ apart on one
  board), the spark voltage is not flagged and a forced jump is not detected.
- Current dots: `Simulation.peakI` tracks only resistor, bulb and inductor currents. A capacitor
  spike would otherwise freeze every real dot. Wire colors and dot scaling skip flagged parts.
- Predict mode (`predictMode` in the store) hides readings, wire colors, dots, bulb glow and the
  scope until the student predicts them (`isRevealed`, `showsHints` in `boardModel.ts`). Each
  quantity (V, I) is revealed separately, power needs both, and each gets one try. Grading is in
  `src/board/predict.ts`: within 5% is correct, within 20% is close; a wrong sign does not score.
  Predictions are cleared on any edit, mode switch, or clock reset. In Time mode a reading that
  vanishes on a finer step (`gradedReading`) is graded as 0: an uncharged capacitor reads about
  50 nV at t = 0. A prediction of exactly 0 also counts if the reading is under the
  part's `zeroFloor`: the most that leakage (GMIN from every node) or round-off (C/h for a capacitor's
  current in Time mode) can leave on that part. Fixed fractions of full scale failed both ways.
- Circuit files: `src/board/circuitFile.ts` saves `{ app, version: 1, … }` JSON. `parseFile`
  validates everything (it is outside input) and builds clean objects; at most 300 parts. On
  load every part gets a fresh id (file ids like `__proto__` would break object keys), and a
  file counts as an unedited preset only if every part matches the preset. Autosave
  (`src/board/autosave.ts`) writes the same format to localStorage 0.5 s after a change and the
  store restores it at startup. Every storage call is guarded.
- Study content (`src/content`): one `units/unitNN.md` (front matter plus the sections Summary,
  Key equations, Worked example, Try it, Common mistakes) and one `questions/unitNN.json` (exactly
  5 questions, multiple choice or numeric) per unit. `_template.*` files are the format reference,
  previewed at `/study/template` and kept out of the unit list. `load.ts` reads them at build time
  with `import.meta.glob`; `parse.ts` checks them; `tests/content.test.ts` enforces the rules.
  The front matter parser is hand-written (a YAML subset), so no YAML dependency.
- In question JSON every TeX backslash must be doubled (`\\times`). A single one turns `\t`,
  `\f`, `\b`, `\r`, `\n` into control characters, which the parser rejects. Write such files with
  the editor tools: a Bash heredoc on this machine collapsed `\\` to `\`.
- Markdown renders through `src/study/markdown.ts` (`marked` plus a KaTeX extension for `$…$` and
  `$$…$$`). Raw HTML is escaped and only https links are links. KaTeX shows a typo as red text on
  the page, so `contentProblems` finds typos and stray `$`, and the content test fails on them.
- A unit lists one or more interactives. `board:<preset>` links to `/board?preset=…`. The board
  asks first if the student has a circuit of their own, since loading replaces it and the autosave.
- Grading is in `src/study/grade.ts`: relative tolerance, except an answer of 0, which needs its
  own `absTolerance`. Nothing picked or unreadable input is not an attempt, and neither is
  repeating the same answer or rechecking a solved question. The explanation shows after any
  checked answer.
- AP Central links live in `AP_CENTRAL_FRQ` (`src/content/units.ts`), one per course.
- Polish (Milestone 9): dark mode remaps Tailwind's color variables in `src/index.css` (each
  shade gets its opposite), so components need no `dark:` classes. Use only the palettes listed
  there (slate, blue, emerald, amber, red, violet, white), or add the new one to both blocks.
  SVG drawings, the board, and the scope use fixed colors, so they carry `light-island`.
  `src/theme.ts` stores Auto, Light, or Dark; `index.html` applies it before the first paint.
  Board shortcuts are listed in `src/board/shortcuts.ts`. `BASE_PATH` sets Vite's base for
  GitHub Pages (`.github/workflows/deploy.yml`, which also copies index.html to 404.html so deep
  links load). `npm run screenshots` retakes the README pictures.
- Practice (Milestone 8): `src/study/practice.ts` (React-free, tested in `tests/practice.test.ts`)
  builds the question pool from `UNIT_QUESTIONS` only, so template answers never count. First-try
  accuracy is firstTry / questions tried. Quizzes deal evenly across units, unsolved questions
  first, and keep the first checked answer (`recordFirst`). `/practice/review` lists questions
  ever answered wrong, as a snapshot taken when the page opens.
- Progress (`src/store/progressStore.ts`) is saved to localStorage with every access guarded.
  Each question records attempts, whether it was solved, and whether it was right on the first
  try, keyed `unit:questionId`. Template answers are keyed `template:…`, so Milestone 8 stats
  should count only the ids of real units.
- Node: Vite 8 needs Node 20.19+ or 22.12+. `katex` pulls in `commander` 15, which asks for 22.12 or
  newer (PLANNING.md says 20).
  Only the KaTeX command line tool uses it, so on Node 20 it is an install warning.
- Pages are lazy loaded per route (`src/routes.tsx`), so the board's uPlot and the study hub's
  KaTeX and marked only load where they are used.
- Presets may carry a `theory` curve (`src/sim/analytic.ts`). The scope shows it only while the
  preset is unedited (`intact` in the store).
- Element types in `src/sim`: W, R, C, L, V, I, SW, GND, AM (ammeter, stamped as a 0 V source),
  VM (voltmeter, open circuit), B (bulb, resistor stamp; brightness = P / rated, clamped).

## Layout

```text
src/
  sim/          solver.ts, units.ts, presets.ts (pure TypeScript, no React)
  board/        circuit board UI
  study/        study hub UI
  sims/         one folder per non circuit sim (model.ts has no React)
  content/      units/*.md and questions/*.json
  store/        Zustand stores
  App.tsx, main.tsx, routes.tsx
tests/          Vitest tests
e2e/            Playwright smoke test
starter/        original JS solver kit (reference only, not built or linted)
```
