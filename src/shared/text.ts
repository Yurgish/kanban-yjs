export interface TextDiff {
  start: number;
  deleteCount: number;
  insert: string;
}

/**
 * The single changed range between two strings: common prefix and suffix are
 * kept, the middle is replaced. Never splits a UTF-16 surrogate pair (emoji).
 *
 * Used by the Y.Text strategy (write only the changed range) and by the card
 * editor (keep the caret in place after a peer's change).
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

export interface Selection {
  readonly start: number;
  readonly end: number;
}

/**
 * Where a selection ends up after the text changed from `prev` to `next`
 * under it (a peer's edit). Text before the change keeps its offsets, text
 * after it shifts by the length difference, and a caret inside the replaced
 * range moves to the end of the inserted text.
 */
export function mapSelection(
  prev: string,
  next: string,
  selection: Selection,
): Selection {
  const { start, deleteCount, insert } = diffText(prev, next);
  const changedEnd = start + deleteCount;
  const map = (offset: number) => {
    if (offset <= start) return offset;
    if (offset >= changedEnd) return offset + insert.length - deleteCount;
    return start + insert.length;
  };
  return { start: map(selection.start), end: map(selection.end) };
}

const isHighSurrogate = (code: number) => code >= 0xd800 && code <= 0xdbff;
const isLowSurrogate = (code: number) => code >= 0xdc00 && code <= 0xdfff;
