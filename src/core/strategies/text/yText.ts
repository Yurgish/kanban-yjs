import { diffText } from "@shared";
import * as Y from "yjs";
import type { Entry } from "../../doc/schema.ts";
import type { TextField } from "../../model/index.ts";
import type { TextStrategy } from "./types.ts";

/** Variant A: each field is a Y.Text, so concurrent edits merge per character. */
export const yTextStrategy: TextStrategy = {
  init(entry, field, value) {
    entry.set(field, new Y.Text(value));
  },

  read(entry, field) {
    return getText(entry, field).toString();
  },

  // Apply only the changed range. Rewriting the whole text would turn Y.Text
  // into last-writer-wins and lose concurrent edits (E1).
  replace(entry, field, next) {
    const text = getText(entry, field);
    const { start, deleteCount, insert } = diffText(text.toString(), next);
    if (deleteCount > 0) text.delete(start, deleteCount);
    if (insert.length > 0) text.insert(start, insert);
  },
};

function getText(entry: Entry, field: TextField): Y.Text {
  const value = entry.get(field);
  if (value instanceof Y.Text) return value;
  throw new Error(
    `Card field "${field}" is not a Y.Text: the document was created with another text variant.`,
  );
}
