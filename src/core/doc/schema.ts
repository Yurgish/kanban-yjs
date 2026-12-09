import type * as Y from "yjs";

/**
 * The single place that knows the shape of the Y.Doc (PRD §4.1, §4.3).
 *
 * Y.Doc
 * ├── meta:        Y.Map           // board-level flags (seeded)
 * ├── columns:     Y.Map<id, Entry>
 * ├── cards:       Y.Map<id, Entry>
 * ├── members:     Y.Map<userId, Entry>  // everyone who opened the board
 * ├── columnOrder: Y.Array<id>     // order=yArray only (stage 4)
 * └── cardOrder:   Y.Map<columnId, Y.Array<id>>  // order=yArray only (stage 4)
 */
export const ROOT = {
  meta: "meta",
  columns: "columns",
  cards: "cards",
  members: "members",
  columnOrder: "columnOrder",
  cardOrder: "cardOrder",
} as const;

export const META = {
  /** Set once the default columns were created, so they are never re-created. */
  seeded: "seeded",
} as const;

export const CARD = {
  title: "title",
  description: "description",
  columnId: "columnId",
  position: "position",
  deleted: "deleted",
  lastEditedBy: "lastEditedBy",
} as const;

export const COLUMN = {
  title: "title",
  position: "position",
  deleted: "deleted",
} as const;

export const MEMBER = {
  name: "name",
  color: "color",
} as const;

/** One card or column: a nested map of the fields above. */
export type Entry = Y.Map<unknown>;
export type EntryMap = Y.Map<Entry>;

export const getMeta = (doc: Y.Doc): Y.Map<unknown> => doc.getMap(ROOT.meta);
export const getColumns = (doc: Y.Doc): EntryMap =>
  doc.getMap<Entry>(ROOT.columns);
export const getCards = (doc: Y.Doc): EntryMap => doc.getMap<Entry>(ROOT.cards);
export const getMembers = (doc: Y.Doc): EntryMap =>
  doc.getMap<Entry>(ROOT.members);

export function readString(entry: Entry, key: string): string | null {
  const value = entry.get(key);
  return typeof value === "string" ? value : null;
}
