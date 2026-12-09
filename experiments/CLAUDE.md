# experiments

Vitest experiments for report chapter 4 (PRD §6). Node only: no browser, no server, no React. Import only `@core`, `@shared`, `yjs` and Vitest; `node:` built-ins only in `report/` (files, environment). Types come from `tsconfig.experiments.json` (Node, no DOM).

- The harness creates two `Y.Doc`s with **fixed `clientID`s** (A = 1, B = 2), because Yjs breaks concurrent-write ties by clientID and random IDs make results non-reproducible.
- Updates are exchanged explicitly with `Y.encodeStateAsUpdate` / `Y.applyUpdate` in a fixed order. "Offline" means the exchange is delayed.
- Each scenario is written once and runs over every variant with `describe.each(strategyVariants)`. Change one parameter at a time and keep the others at their defaults.
- Scenarios assert convergence (`snapshot` is equal on A and B). They _record_ the outcome (who won, duplicates, lost edits) rather than assert a "correct" winner. An outcome that contradicts the hypothesis is a result, not a test failure.
- Measurements: warm-up first, at least 10 repetitions, report median, IQR, min and max. Record the environment (CPU, OS, Node version, Yjs version).
- Layout: `harness/` (pair of replicas, offline merge, seeded workload, snapshot inspection), `scenarios/` (E1–E8), `measures/` (size, merge time, stats), `report/` (recorder, environment, writers), `config.ts` (N, warm-up and timed runs).
- Each test file records rows with `recorder(file)` and flushes in `afterAll`; the Vitest global teardown (`report/globalSetup.ts`) merges them into `experiments/results/<date>.json` and `.md`. A filtered run (one file) overwrites the day's results with partial ones: rerun the full suite before using them.
- The workload must not break its own text tokens: E8 counts any missing token as a merge loss.
