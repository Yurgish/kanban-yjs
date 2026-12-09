import {
  DEFAULT_CONFIG,
  type IdGenerator,
  createId as randomId,
  type StrategyConfig,
} from "@shared";
import type * as Y from "yjs";
import { buildSnapshot } from "../doc/snapshot.ts";
import type { BoardSnapshot } from "../model/index.ts";
import { createStrategies } from "../strategies/index.ts";
import type { BoardStore } from "./BoardStore.ts";
import * as cards from "./cardOps.ts";
import * as columns from "./columnOps.ts";
import type { OpsContext } from "./context.ts";
import * as members from "./memberOps.ts";
import { watchRemoteCardChanges } from "./remoteChanges.ts";

export interface BoardStoreOptions {
  readonly userId: string;
  readonly config?: StrategyConfig;
  /** Defaults to random ids; experiments pass a deterministic generator. */
  readonly createId?: IdGenerator;
}

/** Wires the configured strategies into the board operations. */
export function createBoardStore(
  doc: Y.Doc,
  options: BoardStoreOptions,
): BoardStore {
  const config = options.config ?? DEFAULT_CONFIG;
  const strategies = createStrategies(config);
  const ctx: OpsContext = {
    doc,
    strategies,
    userId: options.userId,
    createId: options.createId ?? randomId,
  };

  // The snapshot is cached until the next update, so React gets the same
  // object between changes and does not re-render in a loop.
  let cached: BoardSnapshot | null = null;
  const listeners = new Set<() => void>();
  const stops = new Set<() => void>();
  const onUpdate = () => {
    cached = null;
    for (const listener of listeners) listener();
  };
  doc.on("update", onUpdate);

  return {
    doc,
    config,
    userId: options.userId,
    seedDefaultColumns: () => columns.seedDefaultColumns(ctx),
    join: (info) => members.join(ctx, info),
    createColumn: (title, beforeId) =>
      columns.createColumn(ctx, title, beforeId),
    renameColumn: (id, title) => columns.renameColumn(ctx, id, title),
    moveColumn: (id, beforeId) => columns.moveColumn(ctx, id, beforeId),
    deleteColumn: (id) => columns.deleteColumn(ctx, id),
    createCard: (columnId, title, beforeId) =>
      cards.createCard(ctx, columnId, title, beforeId),
    editTitle: (id, title) => cards.editText(ctx, id, "title", title),
    editDescription: (id, text) => cards.editText(ctx, id, "description", text),
    moveCard: (id, target) => cards.moveCard(ctx, id, target),
    deleteCard: (id) => cards.deleteCard(ctx, id),
    restoreCard: (id) => cards.restoreCard(ctx, id),
    snapshot: () => {
      cached ??= buildSnapshot(doc, strategies);
      return cached;
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    onRemoteChange: (listener) => {
      const stop = watchRemoteCardChanges(doc, listener);
      stops.add(stop);
      return () => {
        stop();
        stops.delete(stop);
      };
    },
    destroy: () => {
      doc.off("update", onUpdate);
      listeners.clear();
      for (const stop of stops) stop();
      stops.clear();
    },
  };
}
