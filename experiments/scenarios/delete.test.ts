import { strategyVariants } from "@core";
import { afterAll, describe, expect, it } from "vitest";
import { createPair, TODO } from "../harness/createPair.ts";
import { findCard, locate } from "../harness/inspect.ts";
import { recorder } from "../report/record.ts";

const rec = recorder("scenarios-delete");
afterAll(() => rec.flush());

describe.each(strategyVariants)(
  "delete scenarios ($name)",
  ({ name, config }) => {
    it("E5: A deletes a card while B edits it", () => {
      const { a, b, exchange } = createPair(config);
      const card = a.createCard(TODO, "Task");
      exchange();

      a.deleteCard(card);
      b.editTitle(card, "Task (edited by B)");
      exchange();
      expect(a.snapshot()).toEqual(b.snapshot());
      const visible = findCard(a.snapshot(), card) !== null;

      // Can the card come back, and with B's edit?
      const restored = a.restoreCard(card);
      exchange();
      expect(a.snapshot()).toEqual(b.snapshot());
      const title = findCard(a.snapshot(), card)?.title ?? null;
      rec.add({
        kind: "scenario",
        id: "E5",
        title: "A deletes a card while B edits its text",
        variant: name,
        outcome: {
          visibleAfterMerge: visible,
          restorable: restored,
          editOfBKept: title?.includes("edited by B") ?? false,
        },
      });
    });

    it("E6: A deletes a column while B adds a card to it", () => {
      const { a, b, exchange } = createPair(config);
      const review = a.createColumn("Review");
      exchange();

      a.deleteColumn(review);
      const card = b.createCard(review, "Late card");
      exchange();
      expect(a.snapshot()).toEqual(b.snapshot());
      const location = locate(a.snapshot(), card);

      // FR-9: a card under "No column" can be moved into a real column.
      a.moveCard(card, { columnId: TODO, beforeId: null });
      exchange();
      expect(a.snapshot()).toEqual(b.snapshot());
      rec.add({
        kind: "scenario",
        id: "E6",
        title: "A deletes a column while B adds a card to it",
        variant: name,
        outcome: {
          cardShownIn: location,
          rescuedToColumn: locate(a.snapshot(), card) === TODO,
        },
      });
    });
  },
);
