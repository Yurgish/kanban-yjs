import type { CardId, ColumnId, StrategyConfig } from "@shared";
import type * as Y from "yjs";
import type { BoardSnapshot, CardTarget, MemberInfo } from "../model/index.ts";

/**
 * Every board operation the UI and the experiments may perform (PRD §4).
 * The implementation is the same for all strategy variants.
 *
 * Operations on an id that no longer exists (for example removed by a peer)
 * are silently ignored: in a local-first app that is a normal race, not a bug.
 */
export interface BoardStore {
  readonly doc: Y.Doc;
  readonly config: StrategyConfig;

  /** Creates To Do / In Progress / Done once per board. Safe to call again. */
  seedDefaultColumns(): void;
  /** Adds or updates this user in the member list. No write if unchanged. */
  join(info: MemberInfo): void;

  createColumn(title: string, beforeId?: ColumnId | null): ColumnId;
  renameColumn(id: ColumnId, title: string): void;
  moveColumn(id: ColumnId, beforeId: ColumnId | null): void;
  /** Deletes the column and its cards in one transaction. */
  deleteColumn(id: ColumnId): void;

  createCard(
    columnId: ColumnId,
    title: string,
    beforeId?: CardId | null,
  ): CardId;
  editTitle(id: CardId, title: string): void;
  editDescription(id: CardId, description: string): void;
  moveCard(id: CardId, target: CardTarget): void;
  deleteCard(id: CardId): void;
  /** Returns false when the delete variant cannot restore (hard delete). */
  restoreCard(id: CardId): boolean;

  /** Same object until the document changes (required by useSyncExternalStore). */
  snapshot(): BoardSnapshot;
  /** Called after every document change, local or remote. Returns unsubscribe. */
  subscribe(listener: () => void): () => void;
  /** Detaches from the document. */
  destroy(): void;
}
