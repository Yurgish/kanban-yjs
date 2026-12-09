import type { CardId, ColumnId } from "@shared";
import { describe, expect, it } from "vitest";
import {
  cardTargetFromDraft,
  columnBeforeId,
  type Draft,
  isSameTarget,
  moveInDraft,
  reorderInDraft,
} from "./draft.ts";

const col = (id: string) => id as ColumnId;
const card = (id: string) => id as CardId;

// todo: a b c | doing: d | done: (empty)
function draft(): Draft {
  return {
    columns: [col("todo"), col("doing"), col("done")],
    cards: new Map([
      [col("todo"), [card("a"), card("b"), card("c")]],
      [col("doing"), [card("d")]],
      [col("done"), []],
    ]),
  };
}

const layout = (d: Draft) => Object.fromEntries(d.cards);

describe("moveInDraft", () => {
  it("takes the place of the card it is over, in another column", () => {
    const next = moveInDraft(draft(), card("a"), {
      kind: "card",
      id: card("d"),
    });
    expect(layout(next)).toMatchObject({ todo: ["b", "c"], doing: ["a", "d"] });
  });

  it("goes to the end of an empty column", () => {
    const next = moveInDraft(draft(), card("b"), {
      kind: "column",
      id: col("done"),
    });
    expect(layout(next)).toMatchObject({ todo: ["a", "c"], done: ["b"] });
  });

  it("leaves the draft untouched within the same column", () => {
    const start = draft();
    expect(moveInDraft(start, card("a"), { kind: "card", id: card("c") })).toBe(
      start,
    );
  });
});

describe("reorderInDraft + cardTargetFromDraft", () => {
  it("moves down within a column and targets the next card", () => {
    const next = reorderInDraft(draft(), card("a"), card("b"));
    expect(layout(next).todo).toEqual(["b", "a", "c"]);
    expect(cardTargetFromDraft(next, card("a"))).toEqual({
      columnId: "todo",
      beforeId: "c",
    });
  });

  it("targets the end of the column with beforeId null", () => {
    const next = reorderInDraft(draft(), card("a"), card("c"));
    expect(cardTargetFromDraft(next, card("a"))).toEqual({
      columnId: "todo",
      beforeId: null,
    });
  });

  it("detects a drop on the starting place", () => {
    const start = draft();
    expect(
      isSameTarget(
        cardTargetFromDraft(start, card("b")),
        cardTargetFromDraft(
          reorderInDraft(start, card("b"), card("b")),
          card("b"),
        ),
      ),
    ).toBe(true);
  });
});

describe("columnBeforeId", () => {
  const columns = [col("todo"), col("doing"), col("done")];

  it("moving right puts the column before the one after the target", () => {
    expect(columnBeforeId(columns, col("todo"), col("doing"))).toBe("done");
  });

  it("moving to the last place gives null (append)", () => {
    expect(columnBeforeId(columns, col("todo"), col("done"))).toBeNull();
  });

  it("moving left puts the column before the target", () => {
    expect(columnBeforeId(columns, col("done"), col("todo"))).toBe("todo");
  });

  it("returns undefined when the order does not change", () => {
    expect(columnBeforeId(columns, col("doing"), col("doing"))).toBeUndefined();
  });
});
