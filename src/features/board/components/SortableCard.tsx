import type { CardView as Card } from "@core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import type { DragData } from "../dnd/useBoardDnd.ts";
import { useReportActivity } from "../hooks/usePresence.ts";
import { CardView } from "./CardView.tsx";

/**
 * A card that can be dragged. The whole card is the handle; dragging is off
 * while its text is being edited. Neighbours shift with dnd-kit's own
 * transform; Motion animations come in stage 3.
 */
export function SortableCard({ card }: { card: Card }) {
  const [editing, setEditing] = useState(false);
  const report = useReportActivity();
  const data: DragData = { kind: "card", id: card.id };
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id, data, disabled: editing });

  return (
    <CardView
      ref={setNodeRef}
      card={card}
      onEditingChange={(next) => {
        setEditing(next);
        report(next ? { kind: "editing", itemId: card.id } : null);
      }}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      // The original stays in the list as a faded placeholder.
      className={isDragging ? "opacity-40" : "cursor-grab"}
      {...attributes}
      {...listeners}
    />
  );
}
