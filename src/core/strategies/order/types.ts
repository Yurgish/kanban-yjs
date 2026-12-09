import type { CardId, ColumnId } from "@shared";
import type * as Y from "yjs";
import type { CardTarget } from "../../model/index.ts";

/**
 * Order of every column and card, including deleted ones: filtering is the
 * delete strategy's job, so the two strategies stay independent.
 */
export interface Layout {
  readonly columns: readonly ColumnId[];
  readonly cardsByColumn: ReadonlyMap<ColumnId, readonly CardId[]>;
  /** Extra copies of card ids (always 0 for fractional indexing). */
  readonly duplicates: number;
  /** Extra copies of column ids (always 0 for fractional indexing). */
  readonly columnDuplicates: number;
}

/**
 * How order is stored. A: fractional index fields; B: Y.Array of ids.
 * One `place*` call serves both create and move: both mean "put it before X".
 * The entry must already exist in its map when `place*` is called.
 */
export interface OrderStrategy {
  placeColumn(doc: Y.Doc, id: ColumnId, beforeId: ColumnId | null): void;
  placeCard(doc: Y.Doc, id: CardId, target: CardTarget): void;
  readLayout(doc: Y.Doc): Layout;
}
