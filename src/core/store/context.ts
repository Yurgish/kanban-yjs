import type { IdGenerator } from "@shared";
import type * as Y from "yjs";
import type { Strategies } from "../strategies/index.ts";

/**
 * Transaction origin of every change made through BoardStore. Lets the
 * UndoManager track only local changes (FR-19) and the UI tell its own
 * changes from a peer's (FR-8).
 */
export const LOCAL_ORIGIN = Symbol("kanban-yjs/local");

/** Everything card and column operations need. */
export interface OpsContext {
  readonly doc: Y.Doc;
  readonly strategies: Strategies;
  readonly userId: string;
  readonly createId: IdGenerator;
}

/**
 * Runs `fn` as one transaction: peers receive all of its writes in a single
 * update, never a half-applied operation.
 */
export function transact<T>(ctx: OpsContext, fn: () => T): T {
  let result: T | undefined;
  ctx.doc.transact(() => {
    result = fn();
  }, LOCAL_ORIGIN);
  return result as T;
}
