# kanban-yjs

A local-first kanban board on [Yjs](https://yjs.dev), used as a test bench to compare CRDT data structures: how to store card text, order and deletion. Each decision has two variants that can be switched by configuration, and automated experiments measure the difference. Full spec: [docs/PRD.md](docs/PRD.md).

| Parameter | Variant A (default)                    | Variant B                             |
| --------- | -------------------------------------- | ------------------------------------- |
| `text`    | `yText`: `Y.Text`, per-character merge | `lww`: plain string, last writer wins |
| `order`   | `fractional`: fractional index field   | `yArray`: `Y.Array` of ids            |
| `delete`  | `soft`: `deleted` flag                 | `hard`: entry removed from the map    |

## Requirements

Node.js 24 and npm. Dependencies are pinned to exact versions.

```sh
npm install
```

## Reproducing the experiments

```sh
npm run experiments
```

This runs in Node only (no browser, no server) and takes about a minute. It writes two files:

- `experiments/results/<date>.md`: tables for the report (scenarios E1–E8, document size, tombstone cost, offline merge size, merge time);
- `experiments/results/<date>.json`: the same data, raw, including every timing sample and the environment (CPU, OS, Node and Yjs versions, commit).

Replicas use fixed client ids and the workloads are seeded, so sizes and scenario outcomes are identical on every run; only timings vary. N, warm-up and timed runs are set in [experiments/config.ts](experiments/config.ts). Run the whole suite before using the results: running a single file replaces the day's results with partial ones.

The scenarios are in [experiments/scenarios](experiments/scenarios), the measurements in [experiments/measures](experiments/measures). Each runs once per configuration: the defaults, then one parameter switched to B at a time.

## Running the app

```sh
npm run dev:all   # relay on ws://localhost:1234 and the Vite app
```

Open the printed URL: `/` creates a new board at `/board/<id>`; share that link. Pick variants in the URL, for example `/?order=yArray&text=lww&delete=hard`. Clients with different variants use separate documents. To see sync, open the board in two different browsers (tabs of one browser share local storage).

## Other commands

- `npm run test`: unit tests
- `npm run typecheck`, `npm run lint`
