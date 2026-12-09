import { IndexeddbPersistence } from "y-indexeddb";
import type * as Y from "yjs";

export interface Persistence {
  /** Resolves once the stored updates have been applied to the doc. */
  readonly whenLoaded: Promise<void>;
  destroy(): void;
}

/**
 * Keeps the document in IndexedDB (FR-11): the primary copy of the data lives
 * on the device, so the board opens without a network.
 */
export function createPersistence(doc: Y.Doc, name: string): Persistence {
  const db = new IndexeddbPersistence(name, doc);
  return {
    whenLoaded: db.whenSynced.then(() => undefined),
    destroy: () => void db.destroy(),
  };
}
