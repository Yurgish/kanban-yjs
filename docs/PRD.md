# PRD: Local-first Kanban prototype for comparing data structures in Yjs

Version 0.3 · research practice on "Data structures of local-first web applications for collaborative work". Its results are later reused in the master's thesis on the same topic.

Changes from 0.2:

- The title no longer says "undo research". Undo is optional (G6).
- Exact versions are pinned, and the relay is `@y/websocket-server` (§3).
- The schema of the `Y.Array` order variant is specified (§4.3).
- Fractional-index ties and the atomic move are specified (§4.2, §4.4).
- Experiments use deterministic `clientID`s (§6).
- The soft-delete tombstone cost is added to the measurements (§6.2).
- The layer rules are implemented in `biome.json` (§7.5).

---

## 1. Goal and scope

**Goal.** Build a local-first kanban board on Yjs with full interaction: dragging cards and columns, animations, and column management. Use it as a test bench to compare ways of representing data in a CRDT. The results become chapter 4 of the research practice report and the basis for a conference abstract; the master's thesis later reuses them.

**Context.** The prototype covers chapter 2 of the report (the individual assignment) and provides material for chapters 3 and 4. The research part follows from the decisions the app itself has to make. Its final scope is agreed with the supervisor.

### Goals

- **G1.** Data is stored on the user's device. The app works offline and syncs when a connection is available.
- **G2.** Several clients edit one board at the same time without losing edits. The CRDT guarantees that replicas converge.
- **G3.** Convenient kanban interaction:
  - drag cards between columns and within a column;
  - drag columns;
  - smooth animations;
  - add, rename and delete columns.
- **G4.** Three data-structure decisions (text, order, delete) can be switched by configuration, for a fair comparison.
- **G5.** Experiments are reproducible automated tests that output result tables.
- **G6.** Optional: per-client undo/redo (`Y.UndoManager`).

### Non-goals

- Other CRDT libraries (Automerge, Loro). The comparison stays within Yjs.
- Authentication, accounts and roles. A board is reached only by a link with a random ID. User name and color are stored locally.
- A production server, scaling, encryption, a mobile version.
- A rich UI: comments, labels, due dates, attachments.
- A "lab mode" in the UI. Experiments run as code in tests. The two-client demo uses two browsers.

---

## 2. Architecture

Data lives on the clients. The server only relays updates.

```
Browser A                                   Browser B
┌──────────────────────┐                   ┌──────────────────────┐
│ UI (React)           │                   │ UI (React)           │
│ Y.Doc (board state)  │◄── relay (ws) ──► │ Y.Doc (board state)  │
│ IndexedDB            │  does not resolve │ IndexedDB            │
└──────────────────────┘  conflicts        └──────────────────────┘
        Shared data layer (src/core): same code in the app and in Vitest experiments
```

The primary copy of the data (a `Y.Doc`) lives in each user's browser and is persisted in IndexedDB, so the app works without a network. The `y-websocket` server only relays updates between clients. The chapter 4 experiments do not need the server. Tests create two `Y.Doc`s in memory and exchange updates directly through the shared data layer.

**Access.** A board opens at `/board/<random-id>`. Anyone with the link joins. Real authentication can be added later if needed.

**Room and storage key.** The relay room and the IndexedDB database are named `kanban-yjs/<boardId>/<text>-<order>-<delete>`. The strategy variants are part of the key: clients running different variants on one document would corrupt each other's data, so the same link with another `?order=` opens a separate document.

**Seeding the default columns.** A board created by this page load (the user opened `/`) is seeded right after IndexedDB has loaded, offline too. A board opened by link is seeded only after the first sync with the relay, when the creator's `seeded` flag has arrived and seeding does nothing. Seeding earlier would create a concurrent entry under a fixed column id and could revive a column the creator deleted.

---

## 3. Stack

Every dependency is pinned to an exact version (`.npmrc`: `save-exact=true`). Runtime: Node.js 24 (24.10 at the time of writing).

| Layer              | Choice (version)                                  | Reason                                                                                                                                                                     |
| ------------------ | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Build, language    | Vite 8.4.2, TypeScript 6.0.3                      | Fast start; types help in the data model                                                                                                                                   |
| UI                 | React 19.3.1                                      | Simple for board components                                                                                                                                                |
| CRDT               | `yjs` 13.6.33                                     | Reproducibility of experiments. Yjs 14 (`@y/y`) is a different release line, so do not upgrade mid-study                                                                   |
| Local persistence  | `y-indexeddb` 9.0.12                              | Primary copy of the data on the device                                                                                                                                     |
| Sync (client)      | `y-websocket` 3.1.0                               | Works across browsers and devices; the server does not resolve conflicts                                                                                                   |
| Sync (relay)       | `@y/websocket-server` 0.1.1                       | The server is no longer part of `y-websocket`. 0.1.2+ requires Yjs 14, so 0.1.1 is the last version compatible with Yjs 13. Started by `npm run server` (`localhost:1234`) |
| Presence           | Yjs awareness (from `y-protocols`)                | User name and color, who is online                                                                                                                                         |
| Drag and drop      | `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0 | Stable classic API: sortable cards, moving between columns, sortable columns. `@dnd-kit/react` (0.x) was considered and rejected as pre-1.0                                |
| Animations         | `motion` 15.0.2                                   | Layout animations: smooth moves, enter and exit, a card "travelling" after a remote change                                                                                 |
| Ordering           | `fractional-indexing` 4.0.0                       | Order variant A; the alternative to `Y.Array`                                                                                                                              |
| Styling, base UI   | Tailwind CSS v4.3.5 + shadcn/ui (`new-york`)      | shadcn components are copied into `src/ui`, which matches the `@ui` layer. Motion is not built in and is used separately                                                   |
| Lint, format       | Biome 2.6.10                                      | One tool instead of ESLint and Prettier: lint, format, import sorting, and layer boundaries via `noRestrictedImports`                                                      |
| Tests, experiments | Vitest 5.1.2                                      | Two `Y.Doc`s in memory, deterministic update exchange                                                                                                                      |

**Drag and drop vs Yjs.** A change is written to the document only when the user drops the item: a new placement between the neighbours (§4.4). During the drag the state lives locally in the UI, so the document does not fill up with intermediate updates.

**Drag and drop vs animations.** Both libraries drive `transform`, so their roles are separated:

- `@dnd-kit` moves the dragged item, rendered in a `DragOverlay`;
- Motion animates every other element (`layout`), and is disabled on the element being dragged.

Separate time is reserved for this.

**Text editing vs Yjs.** The write-on-drop rule is about dragging. The card editor writes text on every keystroke so peers see it live; each write is only the changed range (`diffText`), so with `Y.Text` concurrent typing merges per character. A peer's change keeps the local caret next to the same characters (`mapSelection`), for both text variants.

**Highlighting a peer's change (FR-8).** Every `BoardStore` transaction has the origin `LOCAL_ORIGIN`. `BoardStore.onRemoteChange` reports the cards changed by any other transaction, so the UI flashes a card in its last editor's colour. A move is highlighted in both order variants: besides the order (in order variant B, `cardOrder`) it writes the card's `lastEditedBy`.

**Presence vs Yjs.** Who is online and what they are doing (editing or dragging an item) travels through Yjs awareness, a separate channel that is never stored or merged. Publishing "is dragging card X" during a drag therefore does not break the write-on-drop rule.

---

## 4. Data model and variants for comparison

Each data-structure decision is a separate configuration parameter. An experiment changes one parameter and keeps the rest at their defaults, so a difference in results can be attributed to that parameter.

| Parameter | Variant A (default)                    | Variant B                                           | What we test                                         |
| --------- | -------------------------------------- | --------------------------------------------------- | ---------------------------------------------------- |
| `text`    | `Y.Text`: character-level merge        | Plain string in the card `Y.Map` (last-writer-wins) | Edits kept under concurrent editing; document size   |
| `order`   | Fractional index in a `position` field | `Y.Array` of ids                                    | Order convergence; duplicates under concurrent moves |
| `delete`  | Soft delete: `deleted` flag            | Hard delete: `map.delete(id)`                       | Concurrent edits kept; effect on nested data         |

`order` applies to both cards within a column and the columns themselves.

All variants sit behind one interface, `BoardStore`:

- `createCard`, `editTitle`, `moveCard`, `deleteCard`;
- `createColumn`, `renameColumn`, `moveColumn`, `deleteColumn`;
- `snapshot`.

The UI and the tests work only with this interface. Each variant is implemented in its own file.

### 4.1 Y.Doc structure (default variants)

```
Y.Doc
├── meta:    Y.Map                    // seeded flag
├── columns: Y.Map<columnId, Y.Map>   // title, position, deleted
├── cards:   Y.Map<cardId,   Y.Map>   // see table below
└── members: Y.Map<userId,   Y.Map>   // name, color: everyone who opened the board
```

| Card field     | Type                                | Purpose                                                        |
| -------------- | ----------------------------------- | -------------------------------------------------------------- |
| `title`        | `Y.Text` (string in text variant B) | Title                                                          |
| `description`  | `Y.Text` (string in text variant B) | Description                                                    |
| `columnId`     | string                              | Current column (LWW). Order variant A only                     |
| `position`     | string                              | Fractional index within the column (LWW). Order variant A only |
| `deleted`      | boolean                             | Soft-delete flag. Delete variant A only                        |
| `lastEditedBy` | string                              | For notices like "card changed by B"                           |

A column has `title` (string, LWW), `position` (order A) and `deleted` (delete A). On the first open of a board, the columns To Do, In Progress and Done are created. After that the user manages them.

`members` lets peers show a name and color for `lastEditedBy` and list users who are offline (awareness knows only who is online now). Each client writes only its own key, and only when its name or color changed, so opening a board does not grow the document. The experiments do not write members.

All key names and the shape of the document are defined in one place: `src/core/doc/schema.ts`.

### 4.2 Order variant A: fractional index

- Ordering is by `(position, id)`. When two clients insert between the same neighbours, they generate the **same** key. The `id` tie-break makes the order identical on every replica.
- When computing a new position, the neighbours may already have equal keys. `generateKeyBetween(a, b)` throws when `a >= b`, so the strategy must handle equal neighbours. For example, take the nearest strictly smaller or larger key, or rebalance the tied run.
- Positions are computed **only** in `src/core/strategies/order`. The UI passes the neighbour ids and never computes a position itself.

### 4.3 Order variant B: Y.Array

```
Y.Doc
├── columns:     Y.Map<columnId, Y.Map>          // title, deleted (no position)
├── cards:       Y.Map<cardId,   Y.Map>          // no columnId, no position
├── columnOrder: Y.Array<columnId>
└── cardOrder:   Y.Map<columnId, Y.Array<cardId>>
```

- A card's column is the array that contains it. The `columnId` field is not written in this variant.
- A move within a column is delete plus insert in one array. A move between columns is delete from one array plus insert into another.
- Two concurrent moves of the same item can therefore leave it in two places. This is the hypothesis this parameter tests.
- `snapshot` resolves duplicates deterministically: it keeps the first occurrence in column order, then in index order. It also reports the duplicate count, so experiments can measure it.

### 4.4 Moves

- Order A: moving a card writes the new `columnId` and `position` in **one transaction**. Moving a column writes a new `position`.
- Under two concurrent moves of the same item, one wins (LWW). The experiment presents this as expected behaviour, not a bug.
- E3 also checks that the result never mixes `columnId` from one client with `position` from the other.

### 4.5 Deleting a column

- Deleting a column also deletes its cards, in the same transaction and according to the `delete` variant.
- A card added to the column concurrently by another client is not covered by that transaction. It ends up with no visible column. Such cards are shown in a service column "No column" and are not lost. This is experiment E6.
- With hard delete (B), the nested `Y.Text` objects of a deleted card are deleted too. Concurrent edits to them are lost. This is the expected finding for E5.

### 4.6 Why not Y.Array by default

In a `Y.Array`, a move is a delete plus an insert, so two concurrent moves of one item can produce a duplicate. Fractional indexing turns a move into a single LWW write. The `order` parameter tests exactly this hypothesis.

---

## 5. Requirements

Priorities: **P0** must have, **P1** should have, **P2** if time allows.

### 5.1 Board and interaction

| ID    | Requirement                                                                                                                                         | Priority |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-1  | Board with columns; To Do, In Progress, Done are created on first open                                                                              | P0       |
| FR-2  | Create a card with a title                                                                                                                          | P0       |
| FR-3  | Edit title and description in the card editor (click or Enter on a card), written on every keystroke; two users can edit the same text concurrently | P0       |
| FR-4  | Drag cards between columns and within a column; write to the document on drop                                                                       | P0       |
| FR-5  | Delete a card according to the `delete` parameter                                                                                                   | P0       |
| FR-6  | Add, rename and delete columns                                                                                                                      | P0       |
| FR-7  | Drag columns to reorder them                                                                                                                        | P1       |
| FR-8  | Motion animations: enter and exit, smooth moves of cards and columns, animation of changes made by other users                                      | P1       |
| FR-9  | Service column "No column" for cards that lost their column; its cards can be dragged into a real column                                            | P1       |
| FR-10 | Keyboard alternative to dragging: dnd-kit `KeyboardSensor` (Space to lift, arrows to move, Space to drop)                                           | P2       |

### 5.2 Local-first and sync

| ID    | Requirement                                                                                                                                   | Priority |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| FR-11 | Persist to IndexedDB; after a reload without network the data is still there                                                                  | P0       |
| FR-12 | Sync between clients through the y-websocket relay; board at `/board/<id>`                                                                    | P0       |
| FR-13 | Offline/Online toggle in each window and a connection status indicator                                                                        | P0       |
| FR-14 | Random user name and color; members list with online/offline state; highlight of what peers are editing or dragging; last editor on each card | P1       |

### 5.3 Experiment bench

| ID    | Requirement                                                                                        | Priority |
| ----- | -------------------------------------------------------------------------------------------------- | -------- |
| FR-15 | Variants (`text`, `order`, `delete`) are configured by an environment variable or launch parameter | P0       |
| FR-16 | Experiments are Vitest tests on two `Y.Doc`s with controlled update exchange                       | P0       |
| FR-17 | Measure document size and merge time                                                               | P0       |
| FR-18 | Export results to JSON and to a Markdown table for the report                                      | P1       |

### 5.4 Undo (optional)

| ID    | Requirement                                                         | Priority |
| ----- | ------------------------------------------------------------------- | -------- |
| FR-19 | Per-client `Y.UndoManager`; Undo/Redo buttons, Ctrl+Z, Ctrl+Shift+Z | P2       |
| FR-20 | Group small actions into one undo step                              | P2       |
| FR-21 | Notify the user when undo did not change the state                  | P2       |

### 5.5 Non-functional

- **Reproducibility:**
  - exact dependency versions;
  - a deterministic order of scenario steps;
  - fixed `clientID`s in experiments (§6).
- Dragging and animations create no extra document updates: writes happen only on drop.
- **One command per task:** `npm install`, `npm run dev`, `npm run server`, `npm run experiments`.
- The data-layer code is short and commented, because excerpts go into the report appendices. Comments are in English.
- Supported browsers: current Chrome and Firefox.

---

## 6. Experiments

The research part follows from the decisions the app has to make: how to store text, order and deletion. Experiments compare variants A and B of each parameter from §4.

- `npm run experiments` runs them without a browser or server.
- Two `Y.Doc`s live in memory, and updates are passed by calling `Y.applyUpdate` in a fixed order.
- "Offline" is modelled by delaying the exchange.

**Determinism.** Yjs resolves concurrent writes to the same `Y.Map` key using the clients' `clientID`s. A random `clientID` would make "which edit won" change between runs. The harness therefore assigns fixed `clientID`s (for example `doc.clientID = 1` for A and `2` for B). The report states which client wins ties.

### 6.1 Conflict scenarios (report §4.2)

| #              | Scenario                                                                                                 | Parameter | What we record                                                           |
| -------------- | -------------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------ |
| E1             | A and B concurrently edit different places of one text                                                   | `text`    | Both edits kept?                                                         |
| E2             | A and B concurrently edit the same place of a text                                                       | `text`    | Merge result; no lost characters                                         |
| E3             | A and B concurrently move one card to different places                                                   | `order`   | Convergence, duplicates, which place won, no mixed `columnId`/`position` |
| E4             | A and B concurrently move different cards in one column, including inserting between the same neighbours | `order`   | Both moves kept? Tie handling                                            |
| E5             | A deletes a card while B edits its text                                                                  | `delete`  | Is B's edit gone? Can the card be restored with the edit?                |
| E6             | A deletes a column while B adds a card to it                                                             | `delete`  | Where does the card end up? Is it lost?                                  |
| E7             | A and B concurrently move columns and rename the same column                                             | `order`   | Column order convergence; which title won                                |
| E8             | Both clients work offline for a long time, then merge                                                    | all       | Convergence, no losses                                                   |
| E9 (with undo) | A moved a card, B later moved it again, A undoes                                                         | `order`   | Did undo change the state?                                               |

E1–E8 are mandatory. E9 runs only if the optional undo (FR-19) is implemented.

Each scenario is written once and runs for every variant with `describe.each` over `strategyVariants` from `@core`.

### 6.2 Measurements (report §4.3)

| Metric           | How                                                                                     | Unit  |
| ---------------- | --------------------------------------------------------------------------------------- | ----- |
| Document size    | Length of `Y.encodeStateAsUpdate(doc)` after N operations (N = 100, 1 000, 10 000)      | bytes |
| Tombstone cost   | Document size after creating and then deleting N cards (soft vs hard)                   | bytes |
| Merge time       | `performance.now()` around `Y.applyUpdate` between two documents with N operations each | ms    |
| Offline overhead | Update size after a long offline series of edits and moves                              | bytes |

- Each measurement is repeated at least 10 times after warm-up runs. The report gives the median and the spread (IQR, plus min and max).
- Each metric compares variants A and B of each parameter.
- The environment is recorded with the results: CPU, OS, Node version, Yjs version.

### 6.3 Outputs and abstract

- Each run writes `experiments/results/<date>.json` and `experiments/results/<date>.md`. The tables can go straight into the report.
- A result that did not confirm expectations stays in the report with an explanation.
- The conference abstract (1–2 pages) uses one or two of the most interesting results. Examples: the size difference between `Y.Text` and a string, or delete behaviour under concurrent editing.

---

## 7. Code architecture and project structure

Everything is planned from the start. Each file has one responsibility, dependencies go one way, and shared logic lives in one place.

### 7.1 Principles

- **Dependencies point down only.** A layer imports only from lower layers. The linter enforces this (§7.5).
- **Core has no UI.** `core` knows nothing about React, the DOM, the network or IndexedDB. The app and the Vitest experiments run the same code.
- **Strategies, not copies.** Variants A and B of each parameter implement one interface and are plugged in through a registry. Board operations are written once and do not know which variant is active.
- **A module's public API is its `index.ts`.** From outside, import only from it. Never reach into a module's files.
- **One file, one responsibility.** Shared code moves down to a lower layer instead of being copied.
- **`@` aliases instead of `../../..` between layers.** Each layer has its own alias. Inside a layer or feature, use relative imports.

### 7.2 Layers and dependencies

```
                 app (@app/*)                       server
                      │                        (relay process,
                features (@features/*)          imports nothing
            ┌─────────┼──────────┐               from src/)
         ui (@ui)  sync (@sync)  core (@core) ◄── experiments (@experiments/*)
            └─────────┼──────────┘                     │
                 shared (@shared) ◄────────────────────┘
```

An arrow means "may import". A layer may import from any lower layer, not only the adjacent one. `core` is the heart of the project. `experiments` depends only on `core` and `shared`, so no UI or network code reaches the experiments.

### 7.3 Layer table

| Layer       | Alias            | Responsibility                                                                                                                              | May import                              | May not import                             |
| ----------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------ |
| shared      | `@shared`        | ID types, strategy config and its defaults, reading launch parameters, small utilities                                                      | nothing from the project                | everything else, including `yjs` and React |
| core        | `@core`          | Board model, Y.Doc schema, `text`/`order`/`delete` strategies, `BoardStore`, optional undo                                                  | `@shared`, `yjs`, `fractional-indexing` | React, DOM, network, IndexedDB, `y-*`      |
| sync        | `@sync`          | IndexedDB persistence, WebSocket connection, awareness, connection state. Works with any `Y.Doc` and knows nothing about the board          | `@shared`, `yjs`, `y-*`                 | `@core`, React                             |
| ui          | `@ui`            | Domain-free visual components: button, menu, toast, avatar                                                                                  | `@shared`, React, Motion                | `@core`, `@sync`, `yjs`                    |
| features    | `@features/*`    | User features: `board` (drag and drop, animations), `card-editor`, `presence`, `connection`. Each has components, hooks and its own context | `@ui`, `@sync`, `@core`, `@shared`      | `@app`, other features                     |
| app         | `@app/*`         | Entry point and composition: creates the Y.Doc, strategies, store and sync and passes them to feature contexts; routes                      | all layers below                        | experiments                                |
| experiments | `@experiments/*` | Two-doc harness, scenarios E1–E8, measurements, reports                                                                                     | `@core`, `@shared`, `yjs`, Vitest       | React, `@sync`, `@ui`, `@features`, `y-*`  |
| server      | none             | y-websocket relay                                                                                                                           | `@y/websocket-server`                   | anything from `src/`                       |

### 7.4 File tree

```
kanban-yjs/
├── package.json            // exact versions
├── tsconfig.json           // project references
├── tsconfig.app.json       // src; aliases @shared, @core, @sync, @ui, @features, @app
├── tsconfig.experiments.json // experiments: Node types, aliases @shared, @core
├── tsconfig.node.json      // vite.config.ts, vitest.config.ts
├── vite.config.ts          // aliases from tsconfig (resolve.tsconfigPaths)
├── vitest.config.ts        // projects: unit (src) and experiments, both in Node
├── biome.json              // lint, format, layer boundaries
├── CLAUDE.md
├── README.md
├── docs/PRD.md
│
├── src/
│   ├── shared/                      // L0: no dependencies
│   │   ├── config/
│   │   │   ├── strategyConfig.ts    // { text, order, delete } type and defaults
│   │   │   └── readConfig.ts        // read from env / launch parameters
│   │   ├── ids.ts                   // id generation
│   │   ├── presence.ts              // UserProfile, Activity, activityOn
│   │   ├── text.ts                  // diffText, mapSelection (used by core and card-editor)
│   │   └── index.ts
│   │
│   ├── core/                        // L1: data and logic, no React/DOM/network
│   │   ├── model/
│   │   │   ├── types.ts             // Card, Column, BoardSnapshot: single definition
│   │   │   └── index.ts
│   │   ├── doc/
│   │   │   ├── schema.ts            // Y.Doc key names and shape: single place
│   │   │   ├── createDoc.ts         // create Y.Doc and initial columns
│   │   │   └── snapshot.ts          // read state into BoardSnapshot
│   │   ├── strategies/
│   │   │   ├── text/     { types.ts, yText.ts, lwwText.ts, index.ts }
│   │   │   ├── order/    { types.ts, fractional.ts, yArray.ts, index.ts }
│   │   │   ├── delete/   { types.ts, soft.ts, hard.ts, index.ts }
│   │   │   └── index.ts             // createStrategies(config), strategyVariants
│   │   ├── store/
│   │   │   ├── BoardStore.ts        // board operations interface
│   │   │   ├── cardOps.ts
│   │   │   ├── columnOps.ts
│   │   │   ├── createBoardStore.ts  // assembles the store from strategies
│   │   │   └── index.ts
│   │   ├── undo/createUndo.ts       // UndoManager, optional
│   │   └── index.ts                 // public API of @core
│   │
│   ├── sync/                        // L2: infrastructure, board-agnostic
│   │   ├── persistence.ts           // y-indexeddb
│   │   ├── transport.ts             // y-websocket: connect/disconnect
│   │   ├── presence.ts              // awareness
│   │   ├── connectionState.ts       // offline/connecting/syncing/online
│   │   └── index.ts
│   │
│   ├── ui/                          // L2: domain-free components (shadcn/ui)
│   │   ├── components/              // button, input, textarea, avatar (shadcn + own)
│   │   └── index.ts
│   │
│   ├── features/                    // L3
│   │   ├── board/
│   │   │   ├── components/          // Board, SortableColumn, SortableCard, DragPreview, ColumnMenu
│   │   │   ├── dnd/                 // drag handlers; pass neighbour ids to the store
│   │   │   ├── motion/              // transitions.ts: layout spring, enter/exit, flash
│   │   │   ├── hooks/               // useBoard (store subscription), usePresence (peer activity)
│   │   │   ├── context.ts           // BoardContext, BoardPresenceContext (values provided by app)
│   │   │   └── index.ts
│   │   ├── card-editor/             // CardEditorDialog, LiveTextField (caret kept via mapSelection)
│   │   ├── presence/                // PresenceList, usePeers
│   │   └── connection/              // ConnectionToggle, useConnection
│   │
│   └── app/                         // L4: composition
│       ├── main.tsx
│       ├── App.tsx
│       ├── routes.ts                // /board/:id (no router), storage key
│       ├── identity.ts              // user id, random name and color (localStorage)
│       ├── env.d.ts                 // VITE_SYNC_URL
│       ├── providers/BoardProvider.tsx  // composition root: doc → store → sync → contexts
│       └── styles/global.css
│
└── experiments/                     // depends only on @core and @shared
    ├── config.ts                    // N, warm-up and timed runs
    ├── harness/
    │   ├── createPair.ts            // two stores, same config, fixed clientIDs, exchange()
    │   ├── offline.ts               // work apart, then one merge
    │   ├── workload.ts              // seeded random operations, log for loss checks
    │   └── inspect.ts               // where a card is shown in a snapshot
    ├── scenarios/
    │   ├── text.test.ts             // E1, E2
    │   ├── order.test.ts            // E3, E4, E7
    │   ├── delete.test.ts           // E5, E6
    │   └── offline.test.ts          // E8
    ├── measures/
    │   ├── build.ts                 // documents for the size metrics
    │   ├── size.test.ts
    │   ├── mergeTime.test.ts
    │   └── stats.ts                 // median, IQR
    ├── report/
    │   ├── record.ts                // per-file result fragments
    │   ├── globalSetup.ts           // merges fragments after the run
    │   ├── env.ts                   // CPU, OS, Node, Yjs, commit
    │   ├── writeJson.ts
    │   └── writeMarkdown.ts
    └── results/                     // generated tables for the report
```

The relay has no source file. `npm run server` starts the `y-websocket-server` binary from `@y/websocket-server` (`HOST`/`PORT` env vars, default `localhost:1234`). A `server/` folder appears only if the relay needs custom code.

### 7.5 Aliases and dependency enforcement

Each alias points directly to a layer's `index.ts`, so only the public API can be imported:

```jsonc
// tsconfig.app.json (excerpt)
"paths": {
  "@shared":        ["./src/shared/index.ts"],
  "@core":          ["./src/core/index.ts"],
  "@sync":          ["./src/sync/index.ts"],
  "@ui":            ["./src/ui/index.ts"],
  "@ui/*":          ["./src/ui/*"],          // internal: only for files inside src/ui
  "@features/*":    ["./src/features/*/index.ts"],
  "@app/*":         ["./src/app/*"]
}
```

- `@ui/*` exists because the shadcn CLI generates path-style imports (`@ui/components/...`). It is also declared in the root `tsconfig.json`, the only file the CLI reads (`components.json` maps the shadcn aliases onto it). Biome forbids `@ui/*` everywhere outside `src/ui`, so other layers still go through `@ui`.
- Biome parses the Tailwind v4 directives in CSS (`css.parser.tailwindDirectives`).

- Vite and Vitest resolve aliases from tsconfig natively (`resolve.tsconfigPaths: true`, Vite 8), so there is one source of truth and no plugin.
- `experiments/` has its own `tsconfig.experiments.json` (Node types, no DOM) with the `@shared` and `@core` aliases.
- Biome enforces the boundaries with `style/noRestrictedImports`, configured per folder in `overrides`. Each "May not import" cell of §7.3 is one override block in `biome.json`.
- Each block lists the forbidden aliases and packages, plus relative paths into forbidden layers (`**/core/**` and similar). This stops a relative import from bypassing the alias.

```jsonc
// biome.json (excerpt): core
{
  "includes": ["src/core/**"],
  "linter": {
    "rules": {
      "style": {
        "noRestrictedImports": {
          "level": "error",
          "options": {
            "patterns": [
              {
                "group": [
                  "@sync",
                  "@ui",
                  "@features/*",
                  "@app/*",
                  "@experiments/*",
                  "react",
                  "react/**",
                  "react-dom",
                  "react-dom/**",
                  "y-*",
                  "@y/*",
                  "motion",
                  "motion/**",
                  "@dnd-kit/**",
                  "**/sync",
                  "**/sync/**",
                  "**/ui",
                  "**/ui/**",
                  "..."
                ],
                "message": "core does not depend on UI, network, storage or the app: only @shared and yjs."
              }
            ]
          }
        }
      }
    }
  }
}
```

Known limitations of this approach:

- Biome has no dedicated "boundaries" rule, so every layer needs its own block.
- A relative import from one feature into another (`../../presence/...`) is not caught. Code review catches it, or `dependency-cruiser` can be added if needed.
- Inside a feature, imports must be relative. The feature's own alias (`@features/board`) is forbidden there too, which prevents self-import cycles.

### 7.6 Avoiding duplication

| Where a duplicate could appear                          | Solution                                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Two variants of each parameter                          | One interface in `types.ts`, two implementations, one registry. `BoardStore` calls the interface |
| `Card` and `Column` types in UI, core and tests         | Defined once in `core/model`, available via `@core`                                              |
| Y.Doc keys (`cards`, `columns`, ...) in different files | One `schema.ts`                                                                                  |
| Experiment scenarios per variant                        | One scenario plus `describe.each` over `strategyVariants` from `@core`                           |
| Config and defaults                                     | One `shared/config` module that everyone reads                                                   |
| Passing doc and store through components                | One `BoardProvider` in `app` plus hooks in `features`                                            |
| Fractional position computation                         | Only in `core/strategies/order`; the UI passes neighbours                                        |

---

## 8. Acceptance criteria, stages, mapping to the report

### 8.1 Acceptance criteria

1. Two clients in different browsers (for example Chrome and Firefox) open the same board by link and see each other's changes.
2. Cards can be dragged between and within columns. Columns can be added, renamed, deleted and reordered. All changes sync.
3. With the server stopped, the app keeps working. Offline changes merge when the connection returns, and both clients end up in the same state.
4. After a page reload without network, the data is still there (IndexedDB).
5. `text`, `order` and `delete` are switched by configuration with no UI changes.
6. Scenarios E1–E8 run with `npm run experiments` and write their results to `experiments/results/`.
7. Size and merge-time measurements are done for N = 100, 1 000 and 10 000, with at least 10 repetitions each.
8. With the README, another person can reproduce the experiments in 5–10 minutes.

### 8.2 Stages

| Stage           | Content                                                                                      | Result                                      |
| --------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 1. Skeleton     | Vite, React, TypeScript, Yjs, `BoardStore` interface, default variants (core, unit tests)    | Core works in tests                         |
| 1b. Board UI    | Tailwind + shadcn/ui, column management, drag and drop for cards and columns (no animations) | Board works in one client; FR-1…FR-7, FR-10 |
| 2. Local-first  | IndexedDB, y-websocket, Offline/Online, board by link, presence (awareness, members)         | FR-11…FR-14                                 |
| 3. Interaction  | Motion animations, live text co-editing (card editor), "No column" drag and drop             | FR-8, FR-9                                  |
| 4. Variants     | Second implementations of `text`, `order`, `delete`                                          | FR-15                                       |
| 5. Experiments  | E1–E8, size and time measurements, table export                                              | FR-16…FR-18                                 |
| 6. Report       | Screenshots, code excerpts, tables, conference abstract                                      | Report chapters 2–4 and appendices          |
| (optional) Undo | UndoManager, buttons, hotkeys, scenario E9                                                   | FR-19…FR-21                                 |

Stages 1–3 give a demo-ready app. Stages 4–5 give the research material. If time is short, keep `order` and `delete` and postpone `text`.

### 8.3 Mapping to report sections

| Report section                             | Input from the prototype                    |
| ------------------------------------------ | ------------------------------------------- |
| 2.1 Requirements and stack                 | §1, §3, §5 of this PRD                      |
| 2.2 Data model                             | §4: Y.Doc, card and column fields, variants |
| 2.3 Persistence and sync                   | y-indexeddb, y-websocket, Offline/Online    |
| 2.4 Testing offline and concurrent editing | Criteria 1–4, scenarios E1, E2, E8          |
| 4.1 Criteria and method                    | §6: parameters, metrics, repeatability      |
| 4.2 Conflict scenarios                     | E1–E8 (and E9 with undo), results table     |
| 4.3 Size and sync time                     | Measurements from §6.2                      |
| 4.4 Analysis and recommendations           | A vs B comparison per parameter             |
| Appendix A                                 | Conference abstract                         |
| Appendix B                                 | Code excerpts, screenshots, charts          |

---

## 9. Risks and open questions

| Risk                                                  | Mitigation                                                                                      |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `@dnd-kit` and Motion fight over `transform`          | `DragOverlay` for the dragged item; Motion `layout` only on the others; reserve time for tuning |
| Dragging fills the document with intermediate updates | Write to Yjs only on drop                                                                       |
| Soft delete does not meet expectations                | That is a result too: explain why and try the other variant                                     |
| Scope too large for the internship                    | Keep P0; animations, column dragging and the `text` variant only if time allows                 |
| Unstable time measurements                            | Warm-up, repetitions, median and IQR, recorded environment                                      |
| Non-deterministic conflict winners                    | Fixed `clientID`s in the harness                                                                |
| Browser sync is flaky during the demo                 | Main results come from tests without a network; the demo only shows the principle               |
| Library APIs change                                   | All versions pinned; do not upgrade to Yjs 14 or `@y/websocket-server` ≥ 0.1.2 during the study |

### Open questions

- How much time is there for the prototype, and is a live demo needed at the defence?
- Has the supervisor agreed to the research scope and to a comparison within Yjs only?
- What language should the UI use, Ukrainian or English? Code, comments and docs are in English.

Resolved in 0.3: Node.js 24 and Yjs 13.6.33 are pinned.
