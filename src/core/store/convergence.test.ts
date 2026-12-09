import { type StrategyConfig, sequentialIds } from "@shared";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { createDoc, DEFAULT_COLUMNS } from "../doc/createDoc.ts";
import { strategyVariants } from "../strategies/index.ts";
import { createBoardStore } from "./createBoardStore.ts";

/** Two replicas with fixed clientIDs; updates are exchanged only when we say so. */
function pair(config: StrategyConfig) {
  const a = createBoardStore(createDoc(1), {
    userId: "A",
    config,
    createId: sequentialIds("a"),
  });
  const b = createBoardStore(createDoc(2), {
    userId: "B",
    config,
    createId: sequentialIds("b"),
  });
  const exchange = () => {
    Y.applyUpdate(b.doc, Y.encodeStateAsUpdate(a.doc));
    Y.applyUpdate(a.doc, Y.encodeStateAsUpdate(b.doc));
  };
  return { a, b, exchange };
}

const [todo, inProgress, done] = DEFAULT_COLUMNS.map((column) => column.id);

describe.each(strategyVariants)(
  "convergence of two replicas ($name)",
  ({ config }) => {
    it("keeps three columns when both clients seed offline", () => {
      const { a, b, exchange } = pair(config);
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
      const { a, b, exchange } = pair(config);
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

    it("does not bring back a deleted default column when a peer joins late", () => {
      // The app seeds a board opened by link only after the first server sync,
      // so the joining client already has the `seeded` flag (PRD §5.2).
      const { a, b, exchange } = pair(config);
      a.seedDefaultColumns();
      a.deleteColumn(todo);
      exchange();
      b.seedDefaultColumns();
      exchange();

      expect(a.snapshot()).toEqual(b.snapshot());
      expect(b.snapshot().columns.map((c) => c.id)).toEqual([inProgress, done]);
    });

    it("keeps both members, each written only by its owner", () => {
      const { a, b, exchange } = pair(config);
      a.join({ name: "Ann", color: "#e11d48" });
      b.join({ name: "Bob", color: "#16a34a" });
      exchange();
      expect([...a.snapshot().members.keys()].sort()).toEqual(["A", "B"]);
      expect(a.snapshot()).toEqual(b.snapshot());
    });

    it("reports the cards a peer changed, and not local changes", () => {
      const { a, b, exchange } = pair(config);
      a.seedDefaultColumns();
      const one = a.createCard(todo, "One");
      const two = a.createCard(todo, "Two");
      exchange();

      const seen: string[][] = [];
      b.onRemoteChange((ids) => seen.push([...ids]));
      b.editTitle(one, "local edit"); // own change: not reported
      a.editDescription(two, "remote text"); // inside the card's Y.Text
      a.moveCard(one, { columnId: done, beforeId: null });
      exchange();

      expect(seen.flat().sort()).toEqual([one, two].sort());
    });
  },
);
