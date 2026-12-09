import { type BoardSnapshot, strategyVariants } from "@core";
import type { CardId } from "@shared";
import { afterAll, describe, expect, it } from "vitest";
import { OFFLINE_OPS } from "../config.ts";
import { COLUMNS, createPair } from "../harness/createPair.ts";
import { allCards } from "../harness/inspect.ts";
import { offline } from "../harness/offline.ts";
import {
  type KnownCard,
  runWorkload,
  type WorkloadLog,
} from "../harness/workload.ts";
import { recorder } from "../report/record.ts";

const rec = recorder("scenarios-offline");
afterAll(() => rec.flush());

/** Cards both clients share before going offline. */
const SHARED_CARDS = 30;

describe.each(strategyVariants)(
  "offline scenario ($name)",
  ({ name, config }) => {
    it("E8: both work offline for a long time, then merge", () => {
      const pair = createPair(config);
      for (let i = 0; i < SHARED_CARDS; i++) {
        pair.a.createCard(COLUMNS[i % COLUMNS.length], `s${i}`);
      }
      pair.exchange();
      const shared = known(pair.a.snapshot());

      let logA: WorkloadLog | undefined;
      let logB: WorkloadLog | undefined;
      offline(
        pair,
        (store) => {
          logA = runWorkload(store, OFFLINE_OPS, 1, shared);
        },
        (store) => {
          logB = runWorkload(store, OFFLINE_OPS, 2, shared);
        },
      );
      if (!logA || !logB) throw new Error("workload did not run");

      const snap = pair.a.snapshot();
      expect(pair.b.snapshot()).toEqual(snap);
      rec.add({
        kind: "scenario",
        id: "E8",
        title: `A and B each make ${OFFLINE_OPS} changes offline, then merge`,
        variant: name,
        outcome: { converged: true, ...losses(snap, shared, logA, logB) },
      });
    });
  },
);

function known(snap: BoardSnapshot): Map<CardId, KnownCard> {
  const cards = new Map<CardId, KnownCard>();
  for (const column of snap.columns) {
    for (const card of column.cards) {
      cards.set(card.id, { title: card.title, columnId: column.id });
    }
  }
  return cards;
}

/**
 * A loss is a card nobody deleted that is not on the board, or a typed token
 * missing from a card that is on it.
 */
function losses(
  snap: BoardSnapshot,
  shared: ReadonlyMap<CardId, KnownCard>,
  ...logs: WorkloadLog[]
) {
  const shown = new Map(allCards(snap).map((card) => [card.id, card.title]));
  const deleted = new Set(logs.flatMap((log) => [...log.deleted]));
  const expected = [
    ...shared.keys(),
    ...logs.flatMap((log) => log.created),
  ].filter((id) => !deleted.has(id));

  let edits = 0;
  let lostEdits = 0;
  for (const log of logs) {
    for (const [id, tokens] of log.tokens) {
      if (deleted.has(id)) continue;
      edits += tokens.length;
      const title = shown.get(id) ?? "";
      lostEdits += tokens.filter((token) => !title.includes(token)).length;
    }
  }
  return {
    cards: expected.length,
    missingCards: expected.filter((id) => !shown.has(id)).length,
    orphans: snap.orphans.length,
    textEdits: edits,
    lostTextEdits: lostEdits,
    duplicates: snap.stats.duplicates,
  };
}
