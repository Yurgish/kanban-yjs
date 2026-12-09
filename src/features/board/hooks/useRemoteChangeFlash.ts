import type { CardId } from "@shared";
import { useEffect, useState } from "react";
import { useBoardStore } from "../context.ts";

/**
 * Increments each time a peer changes this card (its text, column or place),
 * so the card can replay a short highlight keyed by the counter (FR-8).
 * Own changes never count: core reports only transactions made elsewhere.
 */
export function useRemoteChangeFlash(cardId: CardId): number {
  const store = useBoardStore();
  const [count, setCount] = useState(0);
  useEffect(
    () =>
      store.onRemoteChange((ids) => {
        if (ids.has(cardId)) setCount((n) => n + 1);
      }),
    [store, cardId],
  );
  return count;
}
