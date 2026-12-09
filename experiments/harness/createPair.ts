import {
  type BoardStore,
  createBoardStore,
  createDoc,
  DEFAULT_COLUMNS,
} from "@core";
import { type StrategyConfig, sequentialIds } from "@shared";
import * as Y from "yjs";

/** Bytes sent in each direction by one exchange. */
export interface ExchangeSize {
  readonly aToB: number;
  readonly bToA: number;
}

export interface Pair {
  readonly a: BoardStore;
  readonly b: BoardStore;
  /** Sends each replica what the other is missing. Nothing moves until called. */
  exchange(): ExchangeSize;
}

/**
 * Two replicas of one board with the same strategy config.
 *
 * The clientIDs are fixed (A = 1, B = 2): Yjs breaks ties between concurrent
 * writes by clientID, so random ids would change "who won" between runs.
 * Card ids are deterministic too (`a1`, `b1`, ...). A seeds the default
 * columns and B receives them, so both start from the same state.
 */
export function createPair(config: StrategyConfig): Pair {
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

  // Each side encodes only what the other lacks (state vector diff), as the
  // relay protocol does. Both diffs are taken before either is applied.
  const exchange = (): ExchangeSize => {
    const toB = Y.encodeStateAsUpdate(a.doc, Y.encodeStateVector(b.doc));
    const toA = Y.encodeStateAsUpdate(b.doc, Y.encodeStateVector(a.doc));
    Y.applyUpdate(b.doc, toB);
    Y.applyUpdate(a.doc, toA);
    return { aToB: toB.length, bToA: toA.length };
  };

  a.seedDefaultColumns();
  exchange();
  return { a, b, exchange };
}

/** The default columns every pair starts with. */
export const COLUMNS = DEFAULT_COLUMNS.map((column) => column.id);
export const [TODO, IN_PROGRESS, DONE] = COLUMNS;
