import type { BoardSnapshot, CardTarget } from "@core";
import type { CardId, ColumnId } from "@shared";

/**
 * A local copy of the board layout that lives only while something is being
 * dragged. The UI renders it instead of the snapshot, so cards move between
 * columns on screen without touching the Y.Doc. Only the drop writes to the
 * document: one drag = one update.
 */
export interface Draft {
  readonly columns: readonly ColumnId[];
  /** Cards per column, plus the `ORPHANS` bucket ("No column"). */
  readonly cards: ReadonlyMap<ColumnId, readonly CardId[]>;
}

/**
 * The "No column" bucket in a draft (FR-9). Cards can be dragged out of it
 * into a real column, never into it: it is not in `Draft.columns`.
 */
export const ORPHANS = "kanban-yjs/orphans" as ColumnId;

/** What the pointer is over: another card, or a column (possibly empty). */
export type DropTarget =
  | { readonly kind: "card"; readonly id: CardId }
  | { readonly kind: "column"; readonly id: ColumnId };

export function draftFromSnapshot(snapshot: BoardSnapshot): Draft {
  return {
    columns: snapshot.columns.map((column) => column.id),
    cards: new Map([
      ...snapshot.columns.map(
        (column) => [column.id, column.cards.map((card) => card.id)] as const,
      ),
      [ORPHANS, snapshot.orphans.map((card) => card.id)],
    ]),
  };
}

export function columnOf(draft: Draft, cardId: CardId): ColumnId | null {
  for (const [columnId, ids] of draft.cards) {
    if (ids.includes(cardId)) return columnId;
  }
  return null;
}

/**
 * Moves a card to another column while it is dragged over it (dnd-kit's
 * "multiple containers" pattern). Over a card it takes that card's place,
 * over a column it goes to the end. Reordering within the same column is left
 * to the sortable preview and applied on drop by `reorderInDraft`.
 * Returns the same object when nothing changes, so React skips the render.
 */
export function moveInDraft(
  draft: Draft,
  cardId: CardId,
  over: DropTarget,
): Draft {
  const from = columnOf(draft, cardId);
  const to = over.kind === "column" ? over.id : columnOf(draft, over.id);
  if (from === null || to === null || from === to || to === ORPHANS) {
    return draft;
  }

  const target = (draft.cards.get(to) ?? []).filter((id) => id !== cardId);
  const overIndex = over.kind === "card" ? target.indexOf(over.id) : -1;
  target.splice(overIndex === -1 ? target.length : overIndex, 0, cardId);

  const cards = new Map(draft.cards);
  cards.set(
    from,
    (draft.cards.get(from) ?? []).filter((id) => id !== cardId),
  );
  cards.set(to, target);
  return { ...draft, cards };
}

/** On drop: moves a card onto the position of another card in the same column. */
export function reorderInDraft(
  draft: Draft,
  cardId: CardId,
  overId: CardId,
): Draft {
  const column = columnOf(draft, cardId);
  if (column === null || column !== columnOf(draft, overId)) return draft;
  const ids = draft.cards.get(column) ?? [];
  const cards = new Map(draft.cards);
  cards.set(column, arrayMove(ids, ids.indexOf(cardId), ids.indexOf(overId)));
  return { ...draft, cards };
}

/**
 * Turns the card's place in the draft into a BoardStore target: its column and
 * the card right after it. Core computes the actual position from that.
 */
export function cardTargetFromDraft(
  draft: Draft,
  cardId: CardId,
): CardTarget | null {
  const columnId = columnOf(draft, cardId);
  // Still in "No column": there is no real target, so nothing to write.
  if (columnId === null || columnId === ORPHANS) return null;
  const ids = draft.cards.get(columnId) ?? [];
  return { columnId, beforeId: ids[ids.indexOf(cardId) + 1] ?? null };
}

/** True when the drop would put the card exactly where it started. */
export function isSameTarget(a: CardTarget | null, b: CardTarget | null) {
  return a?.columnId === b?.columnId && a?.beforeId === b?.beforeId;
}

/**
 * The `beforeId` for moving a column onto another one's place, or `undefined`
 * when the order does not change (nothing to write).
 */
export function columnBeforeId(
  columns: readonly ColumnId[],
  activeId: ColumnId,
  overId: ColumnId,
): ColumnId | null | undefined {
  const from = columns.indexOf(activeId);
  const to = columns.indexOf(overId);
  if (from === -1 || to === -1 || from === to) return undefined;
  return arrayMove(columns, from, to)[to + 1] ?? null;
}

function arrayMove<T>(items: readonly T[], from: number, to: number): T[] {
  const result = [...items];
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}
