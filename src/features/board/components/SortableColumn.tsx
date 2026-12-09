import type { CardView as Card, ColumnView } from "@core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { CardId } from "@shared";
import { Button, cn } from "@ui";
import { GripVertical, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import { useBoardStore } from "../context.ts";
import type { DragData } from "../dnd/useBoardDnd.ts";
import { useRemoteActivity, useReportActivity } from "../hooks/usePresence.ts";
import { PRESENCE } from "../motion/transitions.ts";
import { AddCardForm } from "./AddCardForm.tsx";
import { EditableText } from "./EditableText.tsx";
import { ActivityLabel, activityOutline } from "./RemoteActivity.tsx";
import { SortableCard } from "./SortableCard.tsx";

interface ColumnFrameProps {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Extra content positioned against the frame (e.g. an activity label). */
  overlay?: ReactNode;
}

/** The look of a column, shared by the sortable column and the drag overlay. */
export function ColumnFrame({
  title,
  actions,
  children,
  className,
  style,
  overlay,
}: ColumnFrameProps) {
  return (
    <section
      style={style}
      className={cn(
        "relative flex w-72 shrink-0 flex-col gap-2 rounded-xl bg-muted p-2",
        className,
      )}
    >
      {overlay}
      <header className="flex items-center gap-1">
        {title}
        {actions}
      </header>
      {children}
    </section>
  );
}

/**
 * A column that can be dragged by its grip. It is also the drop target for
 * cards, which is what makes empty columns reachable.
 */
export function SortableColumn({
  column,
  cards,
  onOpenCard,
}: {
  column: ColumnView;
  cards: readonly Card[];
  onOpenCard: (id: CardId) => void;
}) {
  const store = useBoardStore();
  const report = useReportActivity();
  const remote = useRemoteActivity(column.id);
  const data: DragData = { kind: "column", id: column.id };
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.id, data });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("flex", isDragging && "opacity-40")}
    >
      <ColumnFrame
        style={activityOutline(remote)}
        overlay={<ActivityLabel activities={remote} />}
        title={
          <>
            <Button
              ref={setActivatorNodeRef}
              variant="ghost"
              size="icon"
              aria-label={`Drag column ${column.title}`}
              className="size-6 cursor-grab text-muted-foreground"
              {...attributes}
              {...listeners}
            >
              <GripVertical />
            </Button>
            <EditableText
              value={column.title}
              label="column title"
              onCommit={(title) => store.renameColumn(column.id, title)}
              onEditingChange={(editing) =>
                report(editing ? { kind: "editing", itemId: column.id } : null)
              }
              className="flex-1 font-semibold"
            />
          </>
        }
        actions={
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete column ${column.title}`}
            onClick={() => store.deleteColumn(column.id)}
            className="size-6 text-muted-foreground"
          >
            <Trash2 />
          </Button>
        }
      >
        <SortableContext
          items={cards.map((card) => card.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="relative flex min-h-8 flex-col gap-2">
            {/* Motion animates this wrapper; dnd-kit transforms the card inside.
                layoutId lets a card "travel" to another column after a peer's move. */}
            <AnimatePresence initial={false} mode="popLayout">
              {cards.map((card) => (
                <motion.div
                  key={card.id}
                  layout="position"
                  layoutId={card.id}
                  {...PRESENCE}
                >
                  <SortableCard card={card} onOpen={onOpenCard} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </SortableContext>
        <AddCardForm columnId={column.id} />
      </ColumnFrame>
    </div>
  );
}
