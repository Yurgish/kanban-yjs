import { type Entry, readString } from "../../doc/schema.ts";
import type { TextField } from "../../model/index.ts";
import type { TextStrategy } from "./types.ts";

/**
 * Variant B: each field is a plain string in the card map. A write replaces the
 * whole value, so of two concurrent edits only one survives (last writer wins,
 * ties broken by clientID): the loss E1 and E2 measure.
 */
export const lwwTextStrategy: TextStrategy = {
  init(entry, field, value) {
    entry.set(field, value);
  },

  read: getString,

  // Skip unchanged values: every set is an update that grows the document.
  replace(entry, field, next) {
    if (getString(entry, field) !== next) entry.set(field, next);
  },
};

function getString(entry: Entry, field: TextField): string {
  if (entry.has(field) && readString(entry, field) === null) {
    throw new Error(
      `Card field "${field}" is not a string: the document was created with another text variant.`,
    );
  }
  return readString(entry, field) ?? "";
}
