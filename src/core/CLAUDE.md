# src/core

Pure data layer: board model, Y.Doc schema, strategies and `BoardStore`. It runs both in the browser and in Node experiments, so it may import only `@shared`, `yjs` and `fractional-indexing`.

- `BoardStore` (PRD §4) is the only API the UI and the experiments use: `createCard`, `editTitle`, `moveCard`, `deleteCard`, `createColumn`, `renameColumn`, `moveColumn`, `deleteColumn`, `snapshot`.
- The strategies live in `strategies/{text,order,delete}/`. Each has `types.ts` (interface), one file per variant and `index.ts`. `strategies/index.ts` exports `createStrategies(config)` and `strategyVariants` (used by `describe.each` in the experiments).
- Order variant A: sort by `(position, id)`. Handle equal neighbour keys, because `generateKeyBetween(a, b)` throws when `a >= b` (PRD §4.2).
- Order variant B: `columnOrder: Y.Array`, `cardOrder: Y.Map<columnId, Y.Array>`. The card has no `columnId`. `snapshot` dedupes deterministically and reports the duplicate count (PRD §4.3).
- Deleting a column deletes its cards in the same transaction. Cards whose column is missing or deleted go to the "No column" bucket in `snapshot` (PRD §4.5).
- Keep the files short, with comments that explain _why_. They are quoted in the thesis.
