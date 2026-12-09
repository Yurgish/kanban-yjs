import type { BoardStore } from "@core";
import type { ExchangeSize, Pair } from "./createPair.ts";

/**
 * Models a period offline: both clients work without any exchange, then
 * reconnect once. Returns the size of the merge in each direction, which is
 * the "offline overhead" of PRD §6.2.
 */
export function offline(
  pair: Pair,
  workA: (store: BoardStore) => void,
  workB: (store: BoardStore) => void,
): ExchangeSize {
  workA(pair.a);
  workB(pair.b);
  return pair.exchange();
}
