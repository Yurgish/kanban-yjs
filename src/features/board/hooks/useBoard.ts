import type { BoardSnapshot } from "@core";
import { useSyncExternalStore } from "react";
import { useBoardStore } from "../context.ts";

/**
 * Current board snapshot; re-renders on every document change, local or
 * remote. Works because `store.snapshot()` returns the same object until the
 * document changes, which `useSyncExternalStore` requires.
 */
export function useBoard(): BoardSnapshot {
  const store = useBoardStore();
  return useSyncExternalStore(store.subscribe, store.snapshot);
}
