# experiments

Vitest experiments for thesis chapter 4 (PRD §6). Node only: no browser, no server, no React. Import only `@core`, `@shared`, `yjs` and Vitest.

- The harness creates two `Y.Doc`s with **fixed `clientID`s** (A = 1, B = 2), because Yjs breaks concurrent-write ties by clientID and random IDs make results non-reproducible.
- Updates are exchanged explicitly with `Y.encodeStateAsUpdate` / `Y.applyUpdate` in a fixed order. "Offline" means the exchange is delayed.
- Each scenario is written once and runs over every variant with `describe.each(strategyVariants)`. Change one parameter at a time and keep the others at their defaults.
- Scenarios assert convergence (`snapshot` is equal on A and B). They _record_ the outcome (who won, duplicates, lost edits) rather than assert a "correct" winner. An outcome that contradicts the hypothesis is a result, not a test failure.
- Measurements: warm-up first, at least 10 repetitions, report median, IQR, min and max. Record the environment (CPU, OS, Node version, Yjs version).
- Results go to `experiments/results/<date>.json` and `.md`.
