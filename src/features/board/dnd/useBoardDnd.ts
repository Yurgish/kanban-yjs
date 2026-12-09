import type { BoardSnapshot, BoardStore } from "@core";
import {
  type CollisionDetection,
  closestCorners,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  KeyboardCode,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import type { Activity, CardId, ColumnId } from "@shared";
import { useRef, useState } from "react";
import {
  cardTargetFromDraft,
  columnBeforeId,
  type Draft,
  type DropTarget,
  draftFromSnapshot,
  isSameTarget,
  moveInDraft,
  reorderInDraft,
} from "./draft.ts";

/** Data attached to every draggable/droppable, so handlers know what they hold. */
export type DragData =
  | { kind: "card"; id: CardId }
  | { kind: "column"; id: ColumnId };

const dataOf = (item: { data: { current?: unknown } } | null) =>
  (item?.data.current ?? null) as DragData | null;

/** Cards may land on cards or columns; columns only on columns. */
const collisionDetection: CollisionDetection = (args) => {
  if (dataOf(args.active)?.kind !== "column") return closestCorners(args);
  return closestCorners({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (container) => dataOf(container)?.kind === "column",
    ),
  });
};

/**
 * Connects dnd-kit to the board. While dragging, only a local draft changes;
 * the document is written once, on drop. Cancelling drops the draft.
 * `report` tells peers what is being dragged (awareness, not the document).
 */
export function useBoardDnd(
  store: BoardStore,
  snapshot: BoardSnapshot,
  report: (activity: Activity) => void,
) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [active, setActive] = useState<DragData | null>(null);
  // Handlers read the latest draft synchronously; state alone could be stale.
  const draftRef = useRef<Draft | null>(null);
  const startRef = useRef<Draft | null>(null);

  const updateDraft = (next: Draft | null) => {
    draftRef.current = next;
    setDraft(next);
  };

  const reset = () => {
    startRef.current = null;
    updateDraft(null);
    setActive(null);
    report(null);
  };

  const sensors = useSensors(
    // 5px threshold: a click on a title edits it instead of starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    // Keyboard drag (Space, arrows, Space) is the accessible alternative
    // (FR-10). Enter does not start a drag: it opens the card editor.
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: {
        start: [KeyboardCode.Space],
        cancel: [KeyboardCode.Esc],
        end: [KeyboardCode.Space, KeyboardCode.Enter],
      },
    }),
  );

  const onDragStart = ({ active: item }: DragStartEvent) => {
    const start = draftFromSnapshot(snapshot);
    startRef.current = start;
    updateDraft(start);
    const data = dataOf(item);
    setActive(data);
    if (data) report({ kind: "dragging", itemId: data.id });
  };

  const onDragOver = ({ active: item, over }: DragOverEvent) => {
    const source = dataOf(item);
    const target = dataOf(over) as DropTarget | null;
    if (source?.kind !== "card" || !target || !draftRef.current) return;
    updateDraft(moveInDraft(draftRef.current, source.id, target));
  };

  const onDragEnd = ({ active: item, over }: DragEndEvent) => {
    const source = dataOf(item);
    const target = dataOf(over);
    const start = startRef.current;
    let final = draftRef.current;
    reset();
    if (!source || !start || !final) return;

    if (source.kind === "card") {
      if (target?.kind === "card") {
        final = reorderInDraft(final, source.id, target.id);
      }
      const before = cardTargetFromDraft(start, source.id);
      const after = cardTargetFromDraft(final, source.id);
      // Dropped where it started: no write, no extra update in the document.
      if (after && !isSameTarget(before, after)) {
        store.moveCard(source.id, after);
      }
      return;
    }

    if (target?.kind === "column") {
      const beforeId = columnBeforeId(start.columns, source.id, target.id);
      if (beforeId !== undefined) store.moveColumn(source.id, beforeId);
    }
  };

  return {
    draft,
    active,
    dndContextProps: {
      sensors,
      collisionDetection,
      onDragStart,
      onDragOver,
      onDragEnd,
      onDragCancel: reset,
    },
  };
}
