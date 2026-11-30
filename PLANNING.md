# Physics C Studio Planning Doc

Nov 23, 2026 · @ryo

## Overview

Physics C Studio is a React web app with two halves: an interactive circuit board that solves real circuits live, and a study hub covering all 13 College Board units of AP Physics C Mechanics and E&M. The circuit board is built first because it is the core of Units 10, 11, and 13 and the hardest engineering piece.

**Goals**

- Build intuition by letting you change a value and instantly see voltages, currents, and time curves respond.
- Cover every unit in the official order with notes, key equations, an interactive model, and practice questions.
- Track what you get wrong so review time goes to weak spots.
- Be a portfolio piece: clean code, tests, and a public link that shows CompE and EE skills.

## Scope

Version 1 is a working circuit board plus the study hub shell with the six E&M units filled in. Mechanics content and the practice engine follow.

| Area | Version 1 | Later |
| --- | --- | --- |
| Circuit board | Place, wire, edit, delete parts. DC and transient solving. Scope plot. Presets. | Undo and redo history, share links, AC sources and phasors |
| Parts | Wire, resistor, capacitor, inductor, battery, current source, switch, ground, ammeter, voltmeter, bulb | Diode, AC source, logic gates |
| Study hub | Unit pages for Units 8 to 13 with notes, equations, and a linked circuit or sim | Units 1 to 7 with their own sims |
| Practice | 5 original questions per E&M unit with explanations | Full question bank, mixed quizzes, missed question review |
| Progress | Saved in the browser (localStorage) | Optional account sync |

## Tech stack and structure

The app is a Vite project in React and TypeScript with no backend. The physics engine is plain TypeScript with no React imports, so it can be tested on its own.

| Piece | Choice | Why |
| --- | --- | --- |
| Build | Vite | Fast dev server, simple static build |
| UI | React 18 + TypeScript | Typed components, large ecosystem |
| Routing | React Router | One page per unit |
| State | Zustand | Small store for the circuit and progress |
| Board drawing | Plain SVG | Crisp at any zoom, easy click handling |
| Plots | uPlot | Fast live time plots for the scope |
| Math | KaTeX | Renders equations from LaTeX |
| Styling | Tailwind CSS | Quick, consistent layout |
| Tests | Vitest + Playwright | Unit tests for physics, one end to end smoke test |
| Hosting | GitHub Pages or Vercel | Free static hosting |

Folder layout:

```text
physics-c-studio/
  src/
    sim/          solver.ts, units.ts, presets.ts (no React)
    board/        CircuitBoard.tsx, Toolbar, Inspector, Scope
    study/        UnitPage.tsx, QuestionCard.tsx, Equation.tsx
    sims/         one folder per non circuit sim (projectile, fields, ...)
    content/
      units/      unit01.md ... unit13.md (notes with front matter)
      questions/  unit01.json ... unit13.json
    store/        circuitStore.ts, progressStore.ts
    App.tsx, main.tsx, routes.tsx
  tests/          solver.test.ts, units.test.ts, content.test.ts
  e2e/            smoke.spec.ts
  PLANNING.md     this doc, exported
  docs/           development notes and screenshots
```

A starter kit with a tested solver (solver.js, units.js, presets.js, and a test file) comes with this doc. It is ported to TypeScript in Milestone 1.

## Circuit simulator spec

The board solves the circuit with Modified Nodal Analysis every time anything changes, and steps time forward with backward Euler when capacitors or inductors are present. This solver is already written and passes analytic checks.

**Parts**

| Part | Value | How it is modeled |
| --- | --- | --- |
| Wire | none | Merges two nodes into one |
| Resistor | ohms | Conductance 1/R |
| Capacitor | farads | Open in DC. Companion model C/dt in transient |
| Inductor | henries | Short in DC. Companion model L/dt in transient |
| Battery | volts | Ideal voltage source, plus terminal marked |
| Current source | amps | Ideal current source with arrow |
| Switch | open or closed | Click to toggle while running |
| Ground | none | Defines 0 V |
| Ammeter | none | Zero resistance wire that shows its current |
| Voltmeter | none | Infinite resistance probe that shows voltage across it |
| Bulb | ohms | Resistor whose glow scales with power |

**Editing**

1. Pick a part in the toolbar, click a start grid point, click an end grid point.
2. Click a part to select it. The inspector shows its value, voltage, current, and power.
3. Type values with SI prefixes such as 4.7k, 100u, or 10m.
4. Drag an endpoint to rewire. Delete key removes the selection. Rotate with R.
5. Save and load circuits as JSON. Autosave the current board to localStorage.

**What the student sees**

- Live readings on every part, with wires colored by voltage.
- Moving dots along wires whose speed follows current, so direction is obvious.
- Play, pause, step, and speed controls for transient circuits, with a simulated time clock.
- A scope panel that plots the voltage or current of any part over time. Add up to three traces.
- Predict mode: readings stay hidden until you type a prediction, then the board shows how close you were.
- Clear error messages for shorted sources, floating parts, or two sources fighting.

**Presets** (already built and tested)

1. Voltage divider
2. Series and parallel
3. Two loop Kirchhoff problem
4. RC charging, τ = 0.1 s
5. RC discharge through a second resistor
6. RL circuit, τ = 1 ms
7. RLC oscillation, ω₀ = 1000 rad/s
8. Blank board

Later presets: capacitors in series and parallel, Wheatstone bridge, internal resistance of a battery, LC oscillation, and switch opening on an inductor.

## Study content

The hub follows the College Board unit numbering: Mechanics is Units 1 to 7 and E&M continues as Units 8 to 13. Unit titles come from the official course overviews ([Mechanics](https://apcentral.collegeboard.org/media/pdf/ap-physics-c-mechanics-course-overview.pdf), [E&M](https://apcentral.collegeboard.org/media/pdf/ap-physics-c-electricity-and-magnetism-course-overview.pdf)). Topic lists are a working outline to check against the full Course and Exam Description.

| Unit | Title | Key topics | Interactive |
| --- | --- | --- | --- |
| 1 | Kinematics | Vectors, 1D and 2D motion, calculus links between x, v, a, projectiles, relative motion |
| 2 | Force and Translational Dynamics | Center of mass, Newton's laws, free body diagrams, friction, springs, velocity dependent drag, circular motion |
| 3 | Work, Energy, and Power | Work as an integral, work energy theorem, F = −dU/dx, energy conservation, power |
| 4 | Linear Momentum | Impulse, conservation, elastic and inelastic collisions, center of mass motion |
| 5 | Torque and Rotational Dynamics | Rotational kinematics, torque, rotational inertia by integration, parallel axis theorem, equilibrium |
| 6 | Energy and Momentum of Rotating Systems | Rotational KE, rolling, angular momentum and its conservation, orbits |
| 7 | Oscillations | Simple harmonic motion, period and frequency, energy in SHM, simple and physical pendulums |
| 8 | Electric Charges, Fields, and Gauss's Law | Coulomb's law, fields of point charges and continuous distributions, flux, Gauss's law |
| 9 | Electric Potential | Potential energy, potential from field, equipotentials, potential of distributions |
| 10 | Conductors and Capacitors | Conductors in equilibrium, capacitance, parallel plates, dielectrics, combinations, stored energy | Parallel plate explorer plus capacitor presets on the board |
| 11 | Electric Circuits | Current, resistivity, power, Kirchhoff's rules, series and parallel, meters, RC circuits | The circuit board |
| 12 | Magnetic Fields and Electromagnetism | Force on moving charges and wires, Biot Savart law, Ampère's law, fields of wires and solenoids | Charged particle in a B field and a wire field viewer |
| 13 | Electromagnetic Induction | Magnetic flux, Faraday's and Lenz's laws, motional EMF, inductance, LR and LC circuits | Sliding rod sim plus RL and LC presets on the board |

**Each unit page has**

1. A short summary of the big ideas in plain language.
2. Key equations rendered with KaTeX, with each symbol defined.
3. One worked example solved step by step, using calculus where the exam would.
4. The interactive model, with a guided prompt such as "double R and predict τ".
5. Practice questions with instant feedback and a full explanation.
6. Common mistakes for that unit.

All practice questions are original. The app links to released free response questions on AP Central instead of copying them.

**Exam format** (current overviews): each exam has 42 multiple choice questions in 85 minutes and 4 free response questions in 95 minutes, each section worth 50%. College Board says the multiple choice count and section timing change starting with the May 2027 exam, so confirm the new numbers before building a timed mock exam mode.

## Milestones

Build in this order and stop for a review after each one. Milestones 0 to 3 make version 1 of the circuit board.

| # | Milestone | Done when |
| --- | --- | --- |
| 0 | Project setup | npm run dev shows the app shell with a nav bar, router, and empty Board and Study pages. Lint and Vitest run clean. Project notes exist. |
| 1 | Solver in TypeScript | Starter solver, units parser, and presets ported to src/sim with types. All starter tests pass in Vitest. Ammeter, voltmeter, and bulb added with tests. |
| 2 | Board, DC | SVG grid board. Place, select, drag, delete, and edit parts. Inspector shows V, I, P. Presets load. Divider and Kirchhoff presets show the right numbers. |
| 3 | Board, transient | Play, pause, step, and speed. Switches toggle live. Scope plots up to three traces. Current dots animate. RC and RLC presets match the analytic curves. |
| 4 | Board learning tools | Predict mode, save and load JSON, autosave, clear error banners. |
| 5 | Study hub shell | Unit list for 1 to 13, unit page template reading Markdown plus front matter, KaTeX equations, question card, progress saved in localStorage. |
| 6 | E&M units 8 to 13 | Notes, equations, worked example, 5 questions, and an interactive for each unit. Units 10, 11, and 13 open the board with a preset. |
| 7 | Mechanics units 1 to 7 | Same template filled, with one small canvas sim per unit. |
| 8 | Practice engine | Mixed quizzes by unit, missed question review list, per unit accuracy on the dashboard. |
| 9 | Polish and deploy | Works on a phone, dark mode, keyboard shortcuts, README with screenshots, deployed to a public link. |

## Testing and verification

Every physics result is checked against a hand calculation, because a study app that teaches wrong numbers is worse than none.

**Solver checks already passing**

| Circuit | Expected | Solver |
| --- | --- | --- |
| 9 V divider, 1 kΩ and 2 kΩ | Midpoint 6 V, 3 mA | 6.000 V, 3.000 mA |
| 12 V, 1 kΩ + (2 kΩ ∥ 2 kΩ) | 6 mA | 6.000 mA |
| Two loop Kirchhoff, middle node | 90/13 = 6.923 V | 6.923 V |
| RC charge at t = τ | 5(1 − e⁻¹) = 3.1606 V | 3.1605 V |
| RL current at t = τ | 0.05(1 − e⁻¹) = 31.61 mA | 31.61 mA |
| Shorted battery | Flagged as an error | Flagged |

**Rules for new work**

- Every new part or sim gets a Vitest test comparing it to a known formula, within 0.5%.
- A content test checks that every unit file has its required sections and every question has one correct answer and an explanation.
- A Playwright smoke test loads the app, opens the board, loads the RC preset, runs it, and checks the scope has a trace.
- Before closing a milestone, npm test and npm run build must both pass.
- At the end of each milestone, the change is reviewed and every physics result is checked by hand before the commit.

## Open questions

- [ ] Host on GitHub Pages under kimurar153, or on Vercel?
- [ ] Should the repo be public from day one for portfolio use?
- [ ] What are the May 2027 multiple choice count and timing, for a timed mock exam mode?
- [ ] Add a weak areas view later that reorders units by your quiz accuracy?
- [ ] Phone support in version 1, or laptop first?
