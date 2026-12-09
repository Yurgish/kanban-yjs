import type { ColumnId } from "@shared";
import * as Y from "yjs";

/**
 * Columns created on the first open of a board (FR-1).
 *
 * The ids are fixed on purpose. Two clients can open a new board at the same
 * time, or offline, and both will seed it. With random ids the merged board
 * would have six columns; with fixed ids both clients write the same map keys
 * and the merge keeps three.
 */
export const DEFAULT_COLUMNS: readonly { id: ColumnId; title: string }[] = [
  { id: "todo" as ColumnId, title: "To Do" },
  { id: "in-progress" as ColumnId, title: "In Progress" },
  { id: "done" as ColumnId, title: "Done" },
];

/**
 * Creates an empty board document.
 *
 * Yjs breaks ties between concurrent writes by `clientID`, so experiments pass
 * a fixed one to make "which edit won" reproducible. Set it before any edit.
 */
export function createDoc(clientID?: number): Y.Doc {
  const doc = new Y.Doc();
  if (clientID !== undefined) doc.clientID = clientID;
  return doc;
}
