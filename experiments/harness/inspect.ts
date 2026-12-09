import type { BoardSnapshot, CardView } from "@core";
import type { CardId, ColumnId } from "@shared";

/** Every card the snapshot shows: in columns and under "No column". */
export function allCards(snap: BoardSnapshot): CardView[] {
  return [...snap.columns.flatMap((column) => column.cards), ...snap.orphans];
}

export function findCard(snap: BoardSnapshot, id: CardId): CardView | null {
  return allCards(snap).find((card) => card.id === id) ?? null;
}

/** Where a card is shown: a column id, "orphans", or "lost". */
export function locate(
  snap: BoardSnapshot,
  id: CardId,
): ColumnId | "orphans" | "lost" {
  const column = snap.columns.find((c) => c.cards.some((x) => x.id === id));
  if (column) return column.id;
  return snap.orphans.some((x) => x.id === id) ? "orphans" : "lost";
}

/** Card titles of one column, in order. */
export function titlesIn(snap: BoardSnapshot, columnId: ColumnId): string[] {
  const column = snap.columns.find((c) => c.id === columnId);
  return column?.cards.map((card) => card.title) ?? [];
}
