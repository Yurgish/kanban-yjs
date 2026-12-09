import type { CardId, ColumnId } from "@shared";
import * as Y from "yjs";
import { CARD, type Entry, getCards } from "../doc/schema.ts";
import type { CardTarget, TextField } from "../model/index.ts";
import { type OpsContext, transact } from "./context.ts";

export function createCard(
  ctx: OpsContext,
  columnId: ColumnId,
  title: string,
  beforeId: CardId | null = null,
): CardId {
  const id = ctx.createId() as CardId;
  transact(ctx, () => {
    // Attach the entry first: the order strategy finds it in the map.
    const entry = getCards(ctx.doc).set(id, new Y.Map<unknown>());
    ctx.strategies.text.init(entry, "title", title);
    ctx.strategies.text.init(entry, "description", "");
    entry.set(CARD.lastEditedBy, ctx.userId);
    ctx.strategies.order.placeCard(ctx.doc, id, { columnId, beforeId });
  });
  return id;
}

export function editText(
  ctx: OpsContext,
  id: CardId,
  field: TextField,
  value: string,
): void {
  withCard(ctx, id, (entry) => {
    ctx.strategies.text.replace(entry, field, value);
    entry.set(CARD.lastEditedBy, ctx.userId);
  });
}

export function moveCard(
  ctx: OpsContext,
  id: CardId,
  target: CardTarget,
): void {
  withCard(ctx, id, (entry) => {
    ctx.strategies.order.placeCard(ctx.doc, id, target);
    entry.set(CARD.lastEditedBy, ctx.userId);
  });
}

export function deleteCard(ctx: OpsContext, id: CardId): void {
  transact(ctx, () => ctx.strategies.delete.remove(getCards(ctx.doc), id));
}

export function restoreCard(ctx: OpsContext, id: CardId): boolean {
  return transact(ctx, () =>
    ctx.strategies.delete.restore(getCards(ctx.doc), id),
  );
}

/** Runs `fn` in a transaction if the card still exists (a peer may have removed it). */
function withCard(
  ctx: OpsContext,
  id: CardId,
  fn: (entry: Entry) => void,
): void {
  transact(ctx, () => {
    const entry = getCards(ctx.doc).get(id);
    if (entry) fn(entry);
  });
}
