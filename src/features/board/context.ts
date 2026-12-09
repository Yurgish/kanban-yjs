import type { BoardStore } from "@core";
import { createContext, useContext } from "react";

/** The board's store. The app creates it and provides it here. */
export const BoardContext = createContext<BoardStore | null>(null);

export function useBoardStore(): BoardStore {
  const store = useContext(BoardContext);
  if (!store) throw new Error("useBoardStore must be used inside BoardContext");
  return store;
}
