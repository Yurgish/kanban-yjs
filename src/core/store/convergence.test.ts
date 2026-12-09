import { sequentialIds } from "@shared";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { createDoc, DEFAULT_COLUMNS } from "../doc/createDoc.ts";
import { createBoardStore } from "./createBoardStore.ts";

/** Two replicas with fixed clientIDs; updates are exchanged only when we say so. */
function pair() {
  const a = createBoardStore(createDoc(1), {
    userId: "A",
    createId: sequentialIds("a"),
  });
  const b = createBoardStore(createDoc(2), {
    userId: "B",
    createId: sequentialIds("b"),
  });
  const exchange = () => {
    Y.applyUpdate(b.doc, Y.encodeStateAsUpdate(a.doc));
    Y.applyUpdate(a.doc, Y.encodeStateAsUpdate(b.doc));
  };
  return { a, b, exchange };
}

const [todo, inProgress, done] = DEFAULT_COLUMNS.map((column) => column.id);

describe("convergence of two replicas", () => {
  it("keeps three columns when both clients seed offline", () => {
    const { a, b, exchange } = pair();
    a.seedDefaultColumns();
    b.seedDefaultColumns();
    exchange();

    expect(a.snapshot()).toEqual(b.snapshot());
    expect(a.snapshot().columns.map((c) => c.id)).toEqual([
      todo,
      inProgress,
      done,
    ]);
  });

  it("converges when both move the same card concurrently", () => {
    const { a, b, exchange } = pair();
    a.seedDefaultColumns();
    exchange();
    const card = a.createCard(todo, "Card");
    exchange();

    a.moveCard(card, { columnId: inProgress, beforeId: null });
    b.moveCard(card, { columnId: done, beforeId: null });
    exchange();

    const snap = a.snapshot();
    expect(b.snapshot()).toEqual(snap);
    const holders = snap.columns.filter((c) =>
      c.cards.some((x) => x.id === card),
    );
    expect(holders).toHaveLength(1); // one winner, no duplicate
  });
});
