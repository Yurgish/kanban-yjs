import * as Y from "yjs";

/**
 * The single place that knows the shape of the Y.Doc (PRD §4.1, §4.3).
 *
 * Y.Doc
 * ├── meta:        Y.Map           // board-level flags (seeded)
 * ├── columns:     Y.Map<id, Entry>
 * ├── cards:       Y.Map<id, Entry>
 * ├── members:     Y.Map<userId, Entry>  // everyone who opened the board
 * ├── columnOrder: Y.Array<id>     // order=yArray only
 * └── cardOrder:   Y.Map<columnId, Y.Array<id>>  // order=yArray only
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

/** Order variant B: ids in board order. */
export type IdList = Y.Array<string>;
export const getColumnOrder = (doc: Y.Doc): IdList =>
  doc.getArray<string>(ROOT.columnOrder);
export const getCardOrder = (doc: Y.Doc): Y.Map<IdList> =>
  doc.getMap<IdList>(ROOT.cardOrder);

/** The card list of a column, created on first use. */
export function getCardList(doc: Y.Doc, columnId: string): IdList {
  const lists = getCardOrder(doc);
  return lists.get(columnId) ?? lists.set(columnId, new Y.Array<string>());
}

export function readString(entry: Entry, key: string): string | null {
  const value = entry.get(key);
  return typeof value === "string" ? value : null;
}
