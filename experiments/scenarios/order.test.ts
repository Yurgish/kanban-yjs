import { strategyVariants } from "@core";
import { afterAll, describe, expect, it } from "vitest";
import { createPair, DONE, IN_PROGRESS, TODO } from "../harness/createPair.ts";
import { locate, titlesIn } from "../harness/inspect.ts";
import { recorder } from "../report/record.ts";

const rec = recorder("scenarios-order");
afterAll(() => rec.flush());

describe.each(strategyVariants)(
  "order scenarios ($name)",
  ({ name, config }) => {
    it("E3: both move one card to different places", () => {
      const { a, b, exchange } = createPair(config);
      const card = a.createCard(TODO, "Card");
      const x = a.createCard(IN_PROGRESS, "X");
      const y = a.createCard(DONE, "Y");
      exchange();

      a.moveCard(card, { columnId: IN_PROGRESS, beforeId: x });
      b.moveCard(card, { columnId: DONE, beforeId: y });
      exchange();

      const snap = a.snapshot();
      expect(b.snapshot()).toEqual(snap);
      const column = locate(snap, card);
      const winner = column === IN_PROGRESS ? "A" : column === DONE ? "B" : "-";
      // The card must sit where the winner put it: its column and its position
      // come from the same client, never one from each (PRD §4.4).
      const intended = winner === "A" ? ["Card", "X"] : ["Card", "Y"];
      rec.add({
        kind: "scenario",
        id: "E3",
        title: "A and B move one card to different places",
        variant: name,
        outcome: {
          winner,
          column,
          placedAsWinnerIntended:
            titlesIn(snap, column as typeof TODO).join() === intended.join(),
          duplicates: snap.stats.duplicates,
        },
      });
    });

    it("E4: both insert and move different cards in one column", () => {
      const { a, b, exchange } = createPair(config);
      const [p, q, r, s] = ["P", "Q", "R", "S"].map((t) =>
        a.createCard(TODO, t),
      );
      exchange();

      // Both insert between P and Q (same neighbours) and move a card to the top.
      a.createCard(TODO, "A-new", q);
      a.moveCard(s, { columnId: TODO, beforeId: p });
      b.createCard(TODO, "B-new", q);
      b.moveCard(r, { columnId: TODO, beforeId: p });
      exchange();

      const snap = a.snapshot();
      expect(b.snapshot()).toEqual(snap);
      const order = titlesIn(snap, TODO);
      const at = (title: string) => order.indexOf(title);
      rec.add({
        kind: "scenario",
        id: "E4",
        title: "A and B move different cards in one column, insert at one spot",
        variant: name,
        outcome: {
          order: order.join(" "),
          bothInsertsKept: at("A-new") >= 0 && at("B-new") >= 0,
          bothMovesKept: at("S") < at("P") && at("R") < at("P"),
          duplicates: snap.stats.duplicates,
        },
      });
    });

    it("E7: both reorder columns and rename the same column", () => {
      const { a, b, exchange } = createPair(config);
      a.moveColumn(DONE, TODO);
      a.renameColumn(IN_PROGRESS, "Doing (A)");
      b.moveColumn(TODO, null);
      b.renameColumn(IN_PROGRESS, "Doing (B)");
      exchange();

      const snap = a.snapshot();
      expect(b.snapshot()).toEqual(snap);
      rec.add({
        kind: "scenario",
        id: "E7",
        title: "A and B reorder columns and rename the same column",
        variant: name,
        outcome: {
          order: snap.columns.map((c) => c.id).join(" "),
          title: snap.columns.find((c) => c.id === IN_PROGRESS)?.title ?? "-",
          columnDuplicates: snap.stats.columnDuplicates,
        },
      });
    });
  },
);
