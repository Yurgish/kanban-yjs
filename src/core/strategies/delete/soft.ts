import { CARD } from "../../doc/schema.ts";
import type { DeleteStrategy } from "./types.ts";

// Cards and columns use the same flag name.
const DELETED = CARD.deleted;

/**
 * Variant A: deletion is a flag. The entry and its nested Y.Text stay in the
 * document, so a concurrent edit survives and the card can be restored (E5).
 * The cost is tombstones that never leave the document (measured in §6.2).
 */
export const softDeleteStrategy: DeleteStrategy = {
  isAlive: (entry) => entry.get(DELETED) !== true,

  remove(map, id) {
    map.get(id)?.set(DELETED, true);
  },

  restore(map, id) {
    const entry = map.get(id);
    if (!entry) return false;
    entry.set(DELETED, false);
    return true;
  },
};
