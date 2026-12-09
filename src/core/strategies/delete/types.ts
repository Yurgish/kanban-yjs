import type { Entry, EntryMap } from "../../doc/schema.ts";

/** How deletion is stored. A: `deleted` flag (soft); B: `map.delete(id)` (hard). */
export interface DeleteStrategy {
  isAlive(entry: Entry): boolean;
  remove(map: EntryMap, id: string): void;
  /** Brings a deleted entry back; returns false when that is impossible (hard delete). */
  restore(map: EntryMap, id: string): boolean;
}
