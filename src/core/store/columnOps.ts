import type { ColumnId } from "@shared";
import * as Y from "yjs";
import { DEFAULT_COLUMNS } from "../doc/createDoc.ts";
import { COLUMN, getCards, getColumns, getMeta, META } from "../doc/schema.ts";
import { type OpsContext, transact } from "./context.ts";

export function createColumn(
  ctx: OpsContext,
  title: string,
  beforeId: ColumnId | null = null,
): ColumnId {
  const id = ctx.createId() as ColumnId;
  transact(ctx, () => insertColumn(ctx, id, title, beforeId));
  return id;
}

export function renameColumn(
  ctx: OpsContext,
  id: ColumnId,
  title: string,
): void {
  // Column titles are plain LWW strings in every variant (PRD §4.1).
  transact(ctx, () => getColumns(ctx.doc).get(id)?.set(COLUMN.title, title));
}

export function moveColumn(
  ctx: OpsContext,
  id: ColumnId,
  beforeId: ColumnId | null,
): void {
  transact(ctx, () => {
    if (getColumns(ctx.doc).has(id)) {
      ctx.strategies.order.placeColumn(ctx.doc, id, beforeId);
    }
  });
}

/**
 * Removes the column and the cards it holds right now, in one transaction.
 * A card a peer adds concurrently is not covered and becomes an orphan (E6).
 */
export function deleteColumn(ctx: OpsContext, id: ColumnId): void {
  const { order, delete: del } = ctx.strategies;
  transact(ctx, () => {
    const cards = getCards(ctx.doc);
    for (const cardId of order.readLayout(ctx.doc).cardsByColumn.get(id) ??
      []) {
      del.remove(cards, cardId);
    }
    del.remove(getColumns(ctx.doc), id);
  });
}

/**
 * Creates the default columns once per board.
 *
 * A `seeded` flag, not "the board is empty", decides: otherwise a user who
 * deleted every column would get them back on the next load. Two clients
 * seeding concurrently write the same keys (fixed ids, same positions), so
 * the merge still has three columns.
 */
export function seedDefaultColumns(ctx: OpsContext): void {
  const meta = getMeta(ctx.doc);
  if (meta.get(META.seeded) === true) return;
  transact(ctx, () => {
    for (const { id, title } of DEFAULT_COLUMNS) {
      if (!getColumns(ctx.doc).has(id)) insertColumn(ctx, id, title, null);
    }
    meta.set(META.seeded, true);
  });
}

function insertColumn(
  ctx: OpsContext,
  id: ColumnId,
  title: string,
  beforeId: ColumnId | null,
): void {
  // Attach the entry first: the order strategy finds it in the map.
  const entry = getColumns(ctx.doc).set(id, new Y.Map<unknown>());
  entry.set(COLUMN.title, title);
  ctx.strategies.order.placeColumn(ctx.doc, id, beforeId);
}
