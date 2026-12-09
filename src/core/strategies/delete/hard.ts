import type { DeleteStrategy } from "./types.ts";

/**
 * Variant B: the entry is removed from its map. Its nested Y.Text goes with
 * it, so a peer's concurrent edit to the card is lost and the card cannot be
 * restored (E5). Nothing is left to flag, so every entry still present is alive.
 *
 * A card a peer adds concurrently to a removed column points to a missing
 * column and still shows up under "No column" (E6).
 */
export const hardDeleteStrategy: DeleteStrategy = {
  isAlive: () => true,

  remove(map, id) {
    map.delete(id);
  },

  restore: () => false,
};
