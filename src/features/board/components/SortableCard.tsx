import type { CardView as Card } from "@core";
import { useDraggable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { CardId } from "@shared";
import type { KeyboardEvent } from "react";
import type { DragData } from "../dnd/useBoardDnd.ts";
import { CardView } from "./CardView.tsx";

interface CardProps {
  card: Card;
  onOpen: (id: CardId) => void;
}

/**
 * Click or Enter opens the card editor; a drag (pointer past 5px, or Space)
 * moves the card. Enter is not a drag key (see `useBoardDnd`).
 */
function openHandlers(
  card: Card,
  onOpen: (id: CardId) => void,
  onDragKey: ((event: KeyboardEvent) => void) | undefined,
) {
  return {
    onClick: () => onOpen(card.id),
    onKeyDown: (event: KeyboardEvent) => {
      onDragKey?.(event);
      if (event.key === "Enter") onOpen(card.id);
    },
  };
}

/** dnd-kit types its listeners as `Function`; this is its keyboard activator. */
const dragKeyHandler = (listeners: Record<string, unknown> | undefined) =>
  listeners?.onKeyDown as ((event: KeyboardEvent) => void) | undefined;

/**
 * A card in a column. The whole card is the handle. Neighbours shift with
 * dnd-kit's transform on this node; Motion animates the wrapper around it,
 * so the two never write the same `transform`.
 */
export function SortableCard({ card, onOpen }: CardProps) {
  const data: DragData = { kind: "card", id: card.id };
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id, data });

  return (
    <CardView
      ref={setNodeRef}
      card={card}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      // The original stays in the list as a faded placeholder.
      className={isDragging ? "opacity-40" : "cursor-grab"}
      {...attributes}
      {...listeners}
      {...openHandlers(card, onOpen, dragKeyHandler(listeners))}
    />
  );
}

/**
 * A card in "No column" (FR-9): it can be dragged into a real column, but
 * nothing can be dropped onto it, so it uses `useDraggable`, not sortable.
 */
export function OrphanCard({ card, onOpen }: CardProps) {
  const data: DragData = { kind: "card", id: card.id };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: card.id,
    data,
  });

  return (
    <CardView
      ref={setNodeRef}
      card={card}
      className={isDragging ? "opacity-40" : "cursor-grab"}
      {...attributes}
      {...listeners}
      {...openHandlers(card, onOpen, dragKeyHandler(listeners))}
    />
  );
}
