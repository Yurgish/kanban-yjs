import type { CardId, ColumnId } from "@shared";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { CARD, getCards } from "../../doc/schema.ts";
import { fractionalStrategy } from "./fractional.ts";

const col = "col" as ColumnId;
const id = (value: string) => value as CardId;

function addCard(doc: Y.Doc, cardId: string, beforeId: string | null = null) {
  getCards(doc).set(cardId, new Y.Map());
  fractionalStrategy.placeCard(doc, id(cardId), {
    columnId: col,
    beforeId: beforeId === null ? null : id(beforeId),
  });
}

const order = (doc: Y.Doc) =>
  fractionalStrategy.readLayout(doc).cardsByColumn.get(col);

describe("fractionalStrategy", () => {
  it("inserts at the end, the start and in the middle", () => {
    const doc = new Y.Doc();
    addCard(doc, "b");
    addCard(doc, "a", "b");
    addCard(doc, "d");
    addCard(doc, "c", "d");
    expect(order(doc)).toEqual(["a", "b", "c", "d"]);
  });

  it("moves a card within its column", () => {
    const doc = new Y.Doc();
    for (const card of ["a", "b", "c"]) addCard(doc, card);
    fractionalStrategy.placeCard(doc, id("c"), {
      columnId: col,
      beforeId: id("a"),
    });
    expect(order(doc)).toEqual(["c", "a", "b"]);
  });

  it("handles neighbours with equal keys without throwing", () => {
    const doc = new Y.Doc();
    for (const card of ["a", "b", "c"]) addCard(doc, card);
    // Simulate two concurrent inserts that produced the same key.
    const cards = getCards(doc);
    cards.get("c")?.set(CARD.position, cards.get("b")?.get(CARD.position));
    expect(order(doc)).toEqual(["a", "b", "c"]); // tie broken by id

    addCard(doc, "x", "c");
    // Lands before the whole tied group (b, c), as documented.
    expect(order(doc)).toEqual(["a", "x", "b", "c"]);
  });
});
