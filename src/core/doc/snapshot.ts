import type { CardId, ColumnId } from "@shared";
import type * as Y from "yjs";
import type {
  BoardSnapshot,
  CardView,
  ColumnView,
  Member,
} from "../model/index.ts";
import type { Strategies } from "../strategies/index.ts";
import {
  CARD,
  COLUMN,
  getCards,
  getColumns,
  getMembers,
  MEMBER,
  readString,
} from "./schema.ts";

/**
 * Reads the document into a plain BoardSnapshot:
 * order (layout) → delete (filter) → text (read). Each strategy does one step.
 */
export function buildSnapshot(
  doc: Y.Doc,
  { order, delete: del, text }: Strategies,
): BoardSnapshot {
  const layout = order.readLayout(doc);
  const columnMap = getColumns(doc);
  const cardMap = getCards(doc);

  const readCard = (id: CardId, columnId: ColumnId | null): CardView | null => {
    const entry = cardMap.get(id);
    if (!entry || !del.isAlive(entry)) return null;
    return {
      id,
      columnId,
      title: text.read(entry, "title"),
      description: text.read(entry, "description"),
      lastEditedBy: readString(entry, CARD.lastEditedBy),
    };
  };
  const readCards = (ids: readonly CardId[], columnId: ColumnId | null) =>
    ids.map((id) => readCard(id, columnId)).filter((card) => card !== null);

  const columns: ColumnView[] = [];
  for (const id of layout.columns) {
    const entry = columnMap.get(id);
    if (!entry || !del.isAlive(entry)) continue;
    columns.push({
      id,
      title: readString(entry, COLUMN.title) ?? "",
      cards: readCards(layout.cardsByColumn.get(id) ?? [], id),
    });
  }

  // Live cards whose column is gone (E6) are kept, not dropped.
  const liveColumns = new Set(columns.map((column) => column.id));
  const orphans: CardView[] = [];
  for (const [columnId, ids] of layout.cardsByColumn) {
    if (!liveColumns.has(columnId)) orphans.push(...readCards(ids, null));
  }

  return {
    columns,
    orphans,
    members: readMembers(doc),
    stats: {
      duplicates: layout.duplicates,
      columnDuplicates: layout.columnDuplicates,
    },
  };
}

function readMembers(doc: Y.Doc): ReadonlyMap<string, Member> {
  const members = new Map<string, Member>();
  for (const [id, entry] of getMembers(doc)) {
    members.set(id, {
      id,
      name: readString(entry, MEMBER.name) ?? id,
      color: readString(entry, MEMBER.color) ?? "#737373",
    });
  }
  return members;
}
