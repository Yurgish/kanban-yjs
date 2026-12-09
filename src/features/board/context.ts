import type { BoardStore } from "@core";
import type { PresenceState } from "@shared";
import type { Presence } from "@sync";
import { createContext, useContext } from "react";

/** The board's store. The app creates it and provides it here. */
export const BoardContext = createContext<BoardStore | null>(null);

export function useBoardStore(): BoardStore {
  const store = useContext(BoardContext);
  if (!store) throw new Error("useBoardStore must be used inside BoardContext");
  return store;
}

/**
 * Awareness, for showing what peers are doing on the board. Optional: without
 * it the board works, just with no highlights. The app provides the same
 * object as the `presence` feature's context.
 */
export const BoardPresenceContext =
  createContext<Presence<PresenceState> | null>(null);
