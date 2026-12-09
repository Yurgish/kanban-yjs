# src/features

User-facing features: `board`, `card-editor`, `presence`, `connection`. Each feature has `components/`, `hooks/`, its own context and an `index.ts` that is its public API.

- A feature never imports another feature or `@app`. Cross-feature data comes through context or props provided by `src/app/providers`.
- Inside a feature, use relative imports, not the `@features/<name>` alias.
- Drag and drop (classic `@dnd-kit/core` + `@dnd-kit/sortable`):
  - keep the in-progress drag state in React only;
  - on drop, call `BoardStore.moveCard` / `moveColumn` with neighbour ids;
  - never compute positions here.
- Animations (Motion): the dragged item renders in a `DragOverlay`, and the other items use `layout`. Do not put a Motion `transform` on the element dnd-kit is moving.
