import type { CardId, ColumnId } from "@shared";
import { generateKeyBetween } from "fractional-indexing";
import {
  CARD,
  COLUMN,
  type EntryMap,
  getCards,
  getColumns,
  readString,
} from "../../doc/schema.ts";
import type { OrderStrategy } from "./types.ts";

/**
 * Variant A: every entry stores a fractional `position` key. A move is a
 * single LWW write of that key, so a concurrent move cannot duplicate an item.
 */
export const fractionalStrategy: OrderStrategy = {
  placeColumn(doc, id, beforeId) {
    const columns = getColumns(doc);
    const siblings = sortEntries(columns, (item) => item.id !== id);
    columns.get(id)?.set(COLUMN.position, keyBefore(siblings, beforeId));
  },

  // Writes columnId and position together; the caller runs this inside one
  // transaction, so a peer never sees one field without the other (E3).
  placeCard(doc, id, { columnId, beforeId }) {
    const cards = getCards(doc);
    const siblings = sortEntries(
      cards,
      (item) => item.id !== id && item.columnId === columnId,
    );
    const entry = cards.get(id);
    if (!entry) return;
    entry.set(CARD.columnId, columnId);
    entry.set(CARD.position, keyBefore(siblings, beforeId));
  },

  readLayout(doc) {
    const columns = sortEntries(getColumns(doc)).map(
      (item) => item.id as ColumnId,
    );
    const cardsByColumn = new Map<ColumnId, CardId[]>();
    for (const item of sortEntries(getCards(doc))) {
      // A card without a column groups under "", which is never a live column,
      // so it lands in the "No column" bucket instead of disappearing.
      const columnId = (item.columnId ?? "") as ColumnId;
      const list = cardsByColumn.get(columnId) ?? [];
      list.push(item.id as CardId);
      cardsByColumn.set(columnId, list);
    }
    return { columns, cardsByColumn, duplicates: 0, columnDuplicates: 0 };
  },
};

interface Positioned {
  id: string;
  position: string | null;
  columnId: string | null;
}

/**
 * Sorted by (position, id). Two clients inserting at the same spot generate the
 * same key, so the id tie-break is what keeps the order equal on every replica.
 * Keys compare by code unit (`<`), never `localeCompare`: that is the order
 * fractional-indexing generates keys in.
 */
function sortEntries(
  map: EntryMap,
  keep: (item: Positioned) => boolean = () => true,
): Positioned[] {
  const items: Positioned[] = [];
  for (const [id, entry] of map.entries()) {
    const item = {
      id,
      position: readString(entry, CARD.position),
      columnId: readString(entry, CARD.columnId),
    };
    // Filter before sorting: a move sorts only its column, not the board.
    if (keep(item)) items.push(item);
  }
  return items.sort(comparePositioned);
}

function comparePositioned(a: Positioned, b: Positioned): number {
  if (a.position !== b.position) {
    if (a.position === null) return 1; // entries without a key go last
    if (b.position === null) return -1;
    return a.position < b.position ? -1 : 1;
  }
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * A key that sorts right before `beforeId`, or after everything when it is
 * `null` or unknown.
 *
 * When neighbours share a key (a concurrent insert), `generateKeyBetween`
 * would throw on `a >= b`, so we step back to the nearest strictly smaller key.
 * The item then lands before the whole tied group rather than inside it: a
 * deliberate limitation that costs no extra writes (discussed with E4).
 */
function keyBefore(sorted: Positioned[], beforeId: string | null): string {
  const keyed = sorted.filter(
    (item): item is Positioned & { position: string } => item.position !== null,
  );
  const index =
    beforeId === null ? -1 : keyed.findIndex((item) => item.id === beforeId);
  if (index === -1) {
    return generateKeyBetween(keyed.at(-1)?.position ?? null, null);
  }
  const upper = keyed[index].position;
  let lower = index - 1;
  while (lower >= 0 && keyed[lower].position === upper) lower--;
  return generateKeyBetween(lower >= 0 ? keyed[lower].position : null, upper);
}
