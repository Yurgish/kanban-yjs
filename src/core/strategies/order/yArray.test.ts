import type { CardId, ColumnId } from "@shared";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  getCardList,
  getCards,
  getColumnOrder,
  getColumns,
} from "../../doc/schema.ts";
import { yArrayStrategy } from "./yArray.ts";

const todo = "todo" as ColumnId;
const done = "done" as ColumnId;
const id = (value: string) => value as CardId;

function addColumn(doc: Y.Doc, columnId: ColumnId) {
  getColumns(doc).set(columnId, new Y.Map());
  yArrayStrategy.placeColumn(doc, columnId, null);
}

function addCard(doc: Y.Doc, cardId: string, columnId = todo) {
  getCards(doc).set(cardId, new Y.Map());
  yArrayStrategy.placeCard(doc, id(cardId), { columnId, beforeId: null });
}

function board(clientID = 1) {
  const doc = new Y.Doc();
  doc.clientID = clientID;
  addColumn(doc, todo);
  addColumn(doc, done);
  return doc;
}

const sync = (a: Y.Doc, b: Y.Doc) => {
  Y.applyUpdate(b, Y.encodeStateAsUpdate(a));
  Y.applyUpdate(a, Y.encodeStateAsUpdate(b));
};

const layout = (doc: Y.Doc) => yArrayStrategy.readLayout(doc);
const cardsIn = (doc: Y.Doc, columnId: ColumnId) =>
  layout(doc).cardsByColumn.get(columnId);

describe("yArrayStrategy", () => {
  it("places columns and cards, before a neighbour or at the end", () => {
    const doc = board();
    for (const card of ["a", "b", "c"]) addCard(doc, card);
    yArrayStrategy.placeColumn(doc, done, todo);
    yArrayStrategy.placeCard(doc, id("c"), {
      columnId: todo,
      beforeId: id("a"),
    });
    yArrayStrategy.placeCard(doc, id("b"), { columnId: done, beforeId: null });

    expect(layout(doc).columns).toEqual([done, todo]);
    expect(cardsIn(doc, todo)).toEqual(["c", "a"]);
    expect(cardsIn(doc, done)).toEqual(["b"]);
    expect(getCards(doc).get("b")?.has("columnId")).toBe(false);
  });

  it("duplicates a card moved concurrently, and dedupes it the same way (E3)", () => {
    const a = board(1);
    addCard(a, "x");
    const b = new Y.Doc();
    b.clientID = 2;
    sync(a, b);

    yArrayStrategy.placeCard(a, id("x"), { columnId: done, beforeId: null });
    yArrayStrategy.placeCard(b, id("x"), { columnId: todo, beforeId: null });
    sync(a, b);

    expect(layout(a)).toEqual(layout(b));
    expect(layout(a).duplicates).toBe(1);
    const holders = [todo, done].filter((c) =>
      cardsIn(a, c)?.includes(id("x")),
    );
    expect(holders).toEqual([todo]); // first occurrence in column order wins

    // The next move cleans up every copy.
    yArrayStrategy.placeCard(a, id("x"), { columnId: done, beforeId: null });
    expect(layout(a).duplicates).toBe(0);
  });

  it("dedupes columns created at the same spot by two clients", () => {
    const a = board(1);
    const b = board(2);
    sync(a, b);

    expect(getColumnOrder(a).length).toBe(4);
    expect(layout(a).columns).toEqual(layout(b).columns);
    expect(layout(a).columns).toHaveLength(2);
    expect(layout(a).columnDuplicates).toBe(2);
  });

  it("keeps a card whose column is gone, and a card in no list", () => {
    const doc = board();
    getCards(doc).set("lost", new Y.Map()); // never placed
    getCardList(doc, "removed").push(["orphan"]);
    getCards(doc).set("orphan", new Y.Map());

    const { cardsByColumn } = layout(doc);
    expect(cardsByColumn.get("removed" as ColumnId)).toEqual(["orphan"]);
    expect(cardsByColumn.get("" as ColumnId)).toEqual(["lost"]);
  });
});
