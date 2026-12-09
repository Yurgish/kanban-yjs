import { type CardId, type StrategyConfig, sequentialIds } from "@shared";
import { describe, expect, it } from "vitest";
import { createDoc, DEFAULT_COLUMNS } from "../doc/createDoc.ts";
import type { BoardSnapshot } from "../model/index.ts";
import { strategyVariants } from "../strategies/index.ts";
import { createBoardStore } from "./createBoardStore.ts";

function setup(config: StrategyConfig) {
  const store = createBoardStore(createDoc(1), {
    userId: "alice",
    config,
    createId: sequentialIds("x"),
  });
  store.seedDefaultColumns();
  return store;
}

const titles = (snap: BoardSnapshot) =>
  Object.fromEntries(
    snap.columns.map((column) => [
      column.title,
      column.cards.map((card) => card.title),
    ]),
  );

const [todo, inProgress, done] = DEFAULT_COLUMNS.map((column) => column.id);

describe.each(strategyVariants)("BoardStore ($name)", ({ config }) => {
  it("seeds the default columns once", () => {
    const store = setup(config);
    store.seedDefaultColumns();
    expect(store.snapshot().columns.map((c) => c.title)).toEqual([
      "To Do",
      "In Progress",
      "Done",
    ]);
  });

  it("does not re-seed after the user deleted every column", () => {
    const store = setup(config);
    for (const { id } of DEFAULT_COLUMNS) store.deleteColumn(id);
    store.seedDefaultColumns();
    expect(store.snapshot().columns).toEqual([]);
  });

  it("creates, edits, moves and deletes cards", () => {
    const store = setup(config);
    const a = store.createCard(todo, "A");
    const b = store.createCard(todo, "B");
    const c = store.createCard(todo, "C", a);
    store.editTitle(b, "B2");
    store.editDescription(b, "details");
    store.moveCard(a, { columnId: done, beforeId: null });
    store.deleteCard(c);

    const snap = store.snapshot();
    expect(titles(snap)).toEqual({
      "To Do": ["B2"],
      "In Progress": [],
      Done: ["A"],
    });
    expect(snap.columns[0].cards[0]).toMatchObject({
      description: "details",
      lastEditedBy: "alice",
    });
  });

  it("restores a deleted card only with soft delete", () => {
    const store = setup(config);
    const a = store.createCard(todo, "A");
    store.deleteCard(a);
    const soft = config.delete === "soft";
    expect(store.restoreCard(a)).toBe(soft);
    expect(titles(store.snapshot())["To Do"]).toEqual(soft ? ["A"] : []);
  });

  it("creates, renames, moves and deletes columns", () => {
    const store = setup(config);
    const review = store.createColumn("Review", done);
    store.renameColumn(inProgress, "Doing");
    store.moveColumn(todo, null);
    store.createCard(review, "R");
    store.deleteColumn(review);

    const snap = store.snapshot();
    expect(snap.columns.map((c) => c.title)).toEqual([
      "Doing",
      "Done",
      "To Do",
    ]);
    expect(snap.orphans).toEqual([]); // the column's cards went with it
  });

  it("ignores operations on ids that do not exist", () => {
    const store = setup(config);
    store.editTitle("missing" as CardId, "x");
    store.moveCard("missing" as CardId, { columnId: todo, beforeId: null });
    expect(titles(store.snapshot())["To Do"]).toEqual([]);
  });

  it("returns the same snapshot object until the document changes", () => {
    const store = setup(config);
    const first = store.snapshot();
    expect(store.snapshot()).toBe(first);

    let calls = 0;
    const unsubscribe = store.subscribe(() => calls++);
    store.createCard(todo, "A");
    expect(calls).toBe(1); // one operation = one transaction = one update
    expect(store.snapshot()).not.toBe(first);
    unsubscribe();
  });

  it("records members and writes nothing when joining again unchanged", () => {
    const store = setup(config);
    store.join({ name: "Swift Otter", color: "#2563eb" });
    expect(store.snapshot().members.get("alice")).toEqual({
      id: "alice",
      name: "Swift Otter",
      color: "#2563eb",
    });

    let updates = 0;
    store.doc.on("update", () => updates++);
    store.join({ name: "Swift Otter", color: "#2563eb" });
    expect(updates).toBe(0);
    store.join({ name: "Calm Fox", color: "#2563eb" });
    expect(updates).toBe(1);
    expect(store.snapshot().members.get("alice")?.name).toBe("Calm Fox");
  });
});
