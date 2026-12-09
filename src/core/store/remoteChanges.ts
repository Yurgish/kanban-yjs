import type { CardId } from "@shared";
import * as Y from "yjs";
import { getCards } from "../doc/schema.ts";
import { LOCAL_ORIGIN } from "./context.ts";

/**
 * Calls `listener` with the ids of cards that a transaction not made through
 * this store (a peer's update, arriving via the relay) has changed. The UI
 * uses it to highlight a peer's edit or move (FR-8).
 *
 * A change anywhere inside a card entry (a field, or a Y.Text in it) is
 * traced up to the entry, whose key in `cards` is the card id. A move is
 * reported in both order variants: besides the order it writes `lastEditedBy`.
 */
export function watchRemoteCardChanges(
  doc: Y.Doc,
  listener: (cardIds: ReadonlySet<CardId>) => void,
): () => void {
  const cards = getCards(doc);
  const onTransaction = (transaction: Y.Transaction) => {
    if (transaction.origin === LOCAL_ORIGIN) return;
    const ids = new Set<CardId>();
    for (const [type, keys] of transaction.changed) {
      if ((type as unknown) === cards) {
        for (const key of keys) if (key !== null) ids.add(key as CardId);
        continue;
      }
      const id = cardIdOf(type, cards);
      if (id !== null) ids.add(id);
    }
    if (ids.size > 0) listener(ids);
  };
  doc.on("afterTransaction", onTransaction);
  return () => doc.off("afterTransaction", onTransaction);
}

/** Walks up the parents of a changed type to the card entry that holds it. */
function cardIdOf(
  type: { readonly _item: Y.Item | null },
  cards: unknown,
): CardId | null {
  let item = type._item;
  while (item) {
    if (item.parent === cards) return item.parentSub as CardId | null;
    item = item.parent instanceof Y.AbstractType ? item.parent._item : null;
  }
  return null;
}
