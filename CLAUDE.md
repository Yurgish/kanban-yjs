# kanban-yjs

Local-first kanban board on Yjs, used as a test bench for comparing CRDT data structures (research practice; the master's thesis later reuses its results). Full spec: [docs/PRD.md](docs/PRD.md). Read the relevant PRD section before starting a stage.

## Commands

- `npm run dev`: Vite app
- `npm run server`: y-websocket relay on `localhost:1234`
- `npm run dev:all`: relay and Vite together, output prefixed `[server]` / `[vite]` (`scripts/dev-all.mjs`, no extra dependency)
- `npm run test`: unit tests next to the code (`src/**/*.test.ts`, Vitest project `unit`); fast, writes nothing
- `npm run experiments`: scenarios E1–E8 and measurements (`experiments/**/*.test.ts`, Vitest project `experiments`, Node, no browser or server, about a minute); writes `experiments/results/<date>.json` and `.md`
- `npm run typecheck`: `tsc -b`
- `npm run lint` / `npm run lint:fix`: Biome (lint, format, import order, layer boundaries)

A task is done only when `npm run lint`, `npm run typecheck` and `npm run test` all pass, plus `npm run experiments` when `src/core`, `src/shared` or `experiments` changed.

Manual sync checks need `npm run server` next to `npm run dev`, and two different browsers or profiles (e.g. a normal and a private window): tabs of one browser share IndexedDB and the user profile in localStorage. The relay URL comes from `VITE_SYNC_URL` (default `ws://localhost:1234`).

Run Vitest from PowerShell, not Git Bash. Git Bash spells the drive `d:` in lowercase, Vitest then loads twice and every test fails with "Cannot read properties of undefined (reading 'config')".

## Layers (enforced by `biome.json`; see PRD §7.3)

Imports go **down only**: `app → features → ui | sync | core → shared`. `experiments` imports only `@core`, `@shared`, `yjs` and Vitest.

| Layer            | Must not import                                                          |
| ---------------- | ------------------------------------------------------------------------ |
| `src/shared`     | anything from the project, `yjs`, React                                  |
| `src/core`       | React, DOM, network, IndexedDB, `y-*`, Motion, dnd-kit                   |
| `src/sync`       | `@core`, React                                                           |
| `src/ui`         | `@core`, `@sync`, `yjs`                                                  |
| `src/features/*` | `@app`, other features (no relative paths into a sibling feature either) |

- Between layers, import through the alias (`@core`, `@shared`, ...), which resolves to the layer's `index.ts`. Never deep-import another layer's files.
- `@ui/*` is internal to `src/ui` (shadcn CLI output, configured in `components.json` and the root `tsconfig.json`). Add components with `npx shadcn@4.24.1 add <name>` from PowerShell; check the new imports are installed and pinned.
- Inside a layer or feature, use relative imports. A feature never imports its own `@features/<name>` alias.
- Shared logic moves down a layer. It is never copied.

## Invariants

- While dragging, write to the Y.Doc **only on drop**, never during the drag. Text in the card editor is the opposite: it is written on every keystroke (live co-editing), and `diffText` (in `@shared`) keeps each write to the changed range.
- Fractional positions are computed **only** in `src/core/strategies/order`. The UI passes neighbour ids.
- Each data-structure choice (`text`, `order`, `delete`) is a strategy: one interface, an A and a B implementation, one registry. Board ops never branch on the active variant.
- Y.Doc key names live only in `src/core/doc/schema.ts`. `Card`, `Column` and `BoardSnapshot` live only in `src/core/model`.
- Presence (who is online, what they edit or drag) goes through awareness in `@sync`, never through the Y.Doc. Only `members` (name, color) is stored in the document, written by `BoardStore.join`.
- A multi-field change (for example a move, or deleting a column with its cards) happens in one `doc.transact`.
- Dependencies are pinned to exact versions (`save-exact`). Do not upgrade to Yjs 14 / `@y/y` or `@y/websocket-server` ≥ 0.1.2. Ask before adding a dependency.

## Conventions

- Code, comments, docs and commit messages are in **English**.
- The data-layer code (`core`) is short and commented, because excerpts go into the report appendices.
- dnd-kit uses the classic API (`@dnd-kit/core` + `@dnd-kit/sortable`). The dragged item is a `DragOverlay`; Motion `layout` animates the other items only.
- Check current docs (Context7) before using the dnd-kit, Motion, Yjs or Biome APIs.
