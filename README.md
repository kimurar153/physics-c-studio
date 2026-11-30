# Physics C Studio

A study app for AP Physics C (Mechanics and Electricity and Magnetism), built around a live
circuit board. Change a value and watch the voltages, currents, and time curves respond.

**Live site: https://kimurar153.github.io/physics-c-studio/**

![The circuit board running an RLC circuit](docs/screenshots/board.png)

## What it does

- **Circuit board.** Place wires, resistors, capacitors, inductors, batteries, current sources,
  switches, meters, and bulbs on a grid. It solves the circuit with modified nodal analysis, in
  DC steady state or step by step in time, with a three-trace scope, current dots, and plain
  language warnings for circuits an ideal solver cannot handle (a shorted battery, a stuck current
  source, an inductor spark). Presets cover dividers, Kirchhoff's rules, RC, RL, RLC, LC, and
  capacitor combinations; the RC, RL, RLC, and LC presets draw the exact curve over the simulated
  one.
- **Predict mode.** Readings stay hidden until you predict them, then you are graded.
- **13 units** in College Board order. Each has a summary, key equations with every symbol
  defined, a worked example using calculus, an interactive with guided "predict, then check"
  steps, five original practice questions with explanations, and common mistakes.
- **14 interactives** beyond the board: projectile motion, falling with drag, potential energy
  curves, collisions, an Atwood machine with a massive pulley, a rolling race, springs and
  pendulums, field lines, a Gaussian surface, equipotentials, parallel plates, a charged particle
  in a magnetic field, wires and solenoids, and a sliding rod.
- **Practice.** Mixed quizzes from any units, a list of every question you missed, and first-try
  accuracy for each unit on the dashboard. Progress is saved in your browser.
- **Works on a phone**, with dark mode and keyboard shortcuts (press `?` on the board).

| Unit page | Field lines | Rolling race |
| --- | --- | --- |
| ![Unit 13 notes](docs/screenshots/unit.png) | ![Electric field lines](docs/screenshots/field-lines.png) | ![Rolling race](docs/screenshots/rolling.png) |

| Dark mode | Phone |
| --- | --- |
| ![Study hub in dark mode](docs/screenshots/study-dark.png) | ![Springs and pendulums on a phone](docs/screenshots/phone.png) |

## Accuracy

A study app that teaches wrong numbers is worse than none, so every physics result is tested
against a hand calculation within 0.5%, with the calculation written next to the expected value.
The solver, the transient runs, and every interactive's model have their own tests, and a
separate review checked every unit's equations, worked example, and answers by hand. All
practice questions are original; for real exam questions, each unit links to the released free
response questions on AP Central.

## Run it

Needs Node 20.19 or newer, or 22.12 or newer (Vite 8's requirement; 22.12 also avoids an install
warning from KaTeX's command line tool).

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest: physics, content, and app logic
npm run lint
npm run build      # type check and production build into dist/
npm run test:e2e   # Playwright, using the installed Chrome
```

`npm run screenshots` retakes the pictures above (start the dev server on port 5199 first).

## How it is built

React 18, TypeScript, Vite, React Router, Zustand, Tailwind CSS, uPlot for the scope, KaTeX and
marked for the notes. There is no backend. The physics lives in `src/sim` (the circuit solver)
and in each `src/sims/<name>/model.ts`, with no React imports, so it is tested on its own in
Node. Unit notes are Markdown files with front matter in `src/content/units`, and questions are
JSON in `src/content/questions`; a content test checks every file's format and that all of its
math renders. `docs/DEVELOPMENT.md` describes the design decisions and known limits in detail.

Pushing to `main` runs `.github/workflows/deploy.yml`, which lints, tests, builds, and publishes
the site to GitHub Pages. In a new repository, first set Settings > Pages > Source to "GitHub
Actions".
