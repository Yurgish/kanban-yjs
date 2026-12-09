import { type BoardStore, createBoardStore, createDoc } from "@core";
import { type StrategyConfig, sequentialIds } from "@shared";
import * as Y from "yjs";
import { COLUMNS } from "../harness/createPair.ts";
import { runWorkload } from "../harness/workload.ts";

/** One client with the default columns, fixed clientID and ids. */
export function singleStore(config: StrategyConfig): BoardStore {
  const store = createBoardStore(createDoc(1), {
    userId: "A",
    config,
    createId: sequentialIds("a"),
  });
  store.seedDefaultColumns();
  return store;
}

/** Bytes of the whole document: what a new client downloads. */
export const docSize = (store: BoardStore): number =>
  Y.encodeStateAsUpdate(store.doc).length;

/** Size after `n` mixed operations (create, type, move, delete). */
export function documentSize(config: StrategyConfig, n: number): number {
  const store = singleStore(config);
  runWorkload(store, n, 1);
  return docSize(store);
}

/** Size after creating `n` cards, and after then deleting all of them. */
export function tombstoneSize(config: StrategyConfig, n: number) {
  const store = singleStore(config);
  const ids = Array.from({ length: n }, (_, i) =>
    store.createCard(COLUMNS[i % COLUMNS.length], `card ${i}`),
  );
  const before = docSize(store);
  for (const id of ids) store.deleteCard(id);
  return { before, after: docSize(store) };
}
