import type { CardId, ColumnId } from "@shared";
import {
  getCardList,
  getCardOrder,
  getCards,
  getColumnOrder,
  type IdList,
} from "../../doc/schema.ts";
import type { OrderStrategy } from "./types.ts";

/**
 * Variant B: order is a Y.Array of ids (`columnOrder`, and one array per
 * column in `cardOrder`). A card's column is the array that holds it.
 *
 * A move is a delete plus an insert. Two clients moving the same item
 * concurrently both delete the one old copy and each insert a new one, so
 * the item can end up twice (E3). `readLayout` hides that deterministically.
 *
 * Ids are never removed on delete: the delete strategy works on the entry
 * maps only, so the two stay independent. With hard delete the stale ids
 * remain in the arrays and `buildSnapshot` skips them.
 */
export const yArrayStrategy: OrderStrategy = {
  placeColumn(doc, id, beforeId) {
    const order = getColumnOrder(doc);
    removeAll(order, id);
    insertBefore(order, id, beforeId);
    // Create the card list with the column, by its single creator. Created
    // lazily, two clients could each create it for the first card, and the
    // map would keep only one of the two arrays.
    getCardList(doc, id);
  },

  // Runs inside the caller's transaction, so peers never see the card
  // removed from the old array but not yet in the new one.
  placeCard(doc, id, { columnId, beforeId }) {
    for (const list of getCardOrder(doc).values()) removeAll(list, id);
    insertBefore(getCardList(doc, columnId), id, beforeId);
  },

  /**
   * Keeps the first occurrence of every id: columns in array order, cards in
   * column order, then index order (PRD §4.3). Every later copy is counted.
   */
  readLayout(doc) {
    const columns = unique(getColumnOrder(doc).toArray()) as ColumnId[];
    const columnDuplicates = getColumnOrder(doc).length - columns.length;

    // Lists of columns not in `columnOrder` go last, sorted by key: map
    // iteration order may differ between replicas, the result must not.
    const lists = getCardOrder(doc);
    const listed = new Set<string>(columns);
    const keys = [
      ...columns.filter((id) => lists.has(id)),
      ...[...lists.keys()].filter((key) => !listed.has(key)).sort(),
    ];

    const seen = new Set<string>();
    let duplicates = 0;
    const cardsByColumn = new Map<ColumnId, CardId[]>();
    for (const key of keys) {
      const ids: CardId[] = [];
      for (const id of lists.get(key)?.toArray() ?? []) {
        if (seen.has(id)) duplicates++;
        else ids.push(id as CardId);
        seen.add(id);
      }
      cardsByColumn.set(key as ColumnId, ids);
    }

    // A card in no array (its array lost a concurrent create) groups under
    // "", which is never a live column: it shows as "No column", not lost.
    const unlisted = [...getCards(doc).keys()]
      .filter((id) => !seen.has(id))
      .sort() as CardId[];
    if (unlisted.length > 0) cardsByColumn.set("" as ColumnId, unlisted);

    return { columns, cardsByColumn, duplicates, columnDuplicates };
  },
};

function unique(ids: readonly string[]): string[] {
  return [...new Set(ids)];
}

/** Deletes every copy of `id`, from the end so the indexes stay valid. */
function removeAll(list: IdList, id: string): void {
  const items = list.toArray();
  for (let i = items.length - 1; i >= 0; i--) {
    if (items[i] === id) list.delete(i, 1);
  }
}

/** Inserts before the first copy of `beforeId`, or at the end. */
function insertBefore(list: IdList, id: string, beforeId: string | null) {
  const index = beforeId === null ? -1 : list.toArray().indexOf(beforeId);
  if (index === -1) list.push([id]);
  else list.insert(index, [id]);
}
