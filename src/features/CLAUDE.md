# src/features

User-facing features: `board`, `card-editor`, `presence`, `connection`. Each feature has `components/`, `hooks/`, its own context and an `index.ts` that is its public API.

- A feature never imports another feature or `@app`. Cross-feature data comes through context or props provided by `src/app/providers`.
- Inside a feature, use relative imports, not the `@features/<name>` alias.
- Drag and drop (classic `@dnd-kit/core` + `@dnd-kit/sortable`, see `board/dnd/`):
  - while dragging, only the local `Draft` in React changes (`dnd/draft.ts`, pure and unit-tested);
  - on drop, call `BoardStore.moveCard` / `moveColumn` once, with neighbour ids; skip the call if nothing moved;
  - never compute positions here.
- Interactive children of a draggable (inputs, buttons) stop `keydown` propagation, otherwise Space/Enter would start a keyboard drag.
- Import UI components from `@ui` only, never `@ui/components/...`.
- Animations (Motion): the dragged item renders in a `DragOverlay`, and the other items use `layout`. Do not put a Motion `transform` on the element dnd-kit is moving.
