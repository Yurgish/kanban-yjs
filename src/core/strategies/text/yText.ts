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

export interface TextDiff {
  start: number;
  deleteCount: number;
  insert: string;
}

/**
 * The single changed range between two strings: common prefix and suffix are
 * kept, the middle is replaced. Never splits a UTF-16 surrogate pair (emoji).
 */
export function diffText(prev: string, next: string): TextDiff {
  const max = Math.min(prev.length, next.length);

  let start = 0;
  while (start < max && prev[start] === next[start]) start++;
  if (start > 0 && isHighSurrogate(prev.charCodeAt(start - 1))) start--;

  let end = 0;
  while (
    end < max - start &&
    prev[prev.length - 1 - end] === next[next.length - 1 - end]
  ) {
    end++;
  }
  if (end > 0 && isLowSurrogate(prev.charCodeAt(prev.length - end))) end--;

  return {
    start,
    deleteCount: prev.length - start - end,
    insert: next.slice(start, next.length - end),
  };
}

const isHighSurrogate = (code: number) => code >= 0xd800 && code <= 0xdbff;
const isLowSurrogate = (code: number) => code >= 0xdc00 && code <= 0xdfff;
