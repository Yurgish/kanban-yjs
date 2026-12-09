import type { CardView as Card } from "@core";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import {
  horizontalListSortingStrategy,
  SortableContext,
} from "@dnd-kit/sortable";
import type { CardId, ColumnId } from "@shared";
import { Button } from "@ui";
import { Plus } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useMemo } from "react";
import { useBoardStore } from "../context.ts";
import { ORPHANS } from "../dnd/draft.ts";
import { useBoardDnd } from "../dnd/useBoardDnd.ts";
import { useBoard } from "../hooks/useBoard.ts";
import { useReportActivity } from "../hooks/usePresence.ts";
import { INSTANT, LAYOUT, PRESENCE } from "../motion/transitions.ts";
import { CardView } from "./CardView.tsx";
import { OrphanCard } from "./SortableCard.tsx";
import { ColumnFrame, SortableColumn } from "./SortableColumn.tsx";

interface BoardProps {
  /** Opens the card editor; the app decides what that is. */
  onOpenCard?: (id: CardId) => void;
}

const noop = () => {};

/**
 * The board. While a drag is in progress it renders the local draft layout;
 * otherwise it renders the snapshot from the store.
 *
 * Motion animates layout changes (enter, exit, a peer's move). During this
 * user's own drag dnd-kit owns the motion, so layout transitions are instant.
 */
export function Board({ onOpenCard = noop }: BoardProps) {
  const store = useBoardStore();
  const snapshot = useBoard();
  const report = useReportActivity();
  const { draft, active, dndContextProps } = useBoardDnd(
    store,
    snapshot,
    report,
  );

  const cardsById = useMemo(() => {
    const map = new Map<CardId, Card>();
    for (const column of snapshot.columns) {
      for (const card of column.cards) map.set(card.id, card);
    }
    for (const card of snapshot.orphans) map.set(card.id, card);
    return map;
  }, [snapshot]);

  const cardsIn = (columnId: ColumnId, fallback: readonly Card[]) =>
    draft
      ? (draft.cards.get(columnId) ?? []).flatMap(
          (id) => cardsById.get(id) ?? [],
        )
      : fallback;
  const orphans = cardsIn(ORPHANS, snapshot.orphans);

  const activeCard = active?.kind === "card" ? cardsById.get(active.id) : null;
  const activeColumn =
    active?.kind === "column"
      ? snapshot.columns.find((column) => column.id === active.id)
      : null;

  return (
    <MotionConfig transition={active ? INSTANT : LAYOUT}>
      <DndContext {...dndContextProps}>
        <div className="flex min-h-0 flex-1 items-start gap-3 overflow-x-auto p-4">
          <SortableContext
            items={snapshot.columns.map((column) => column.id)}
            strategy={horizontalListSortingStrategy}
          >
            <AnimatePresence initial={false} mode="popLayout">
              {snapshot.columns.map((column) => (
                <motion.div key={column.id} layout="position" {...PRESENCE}>
                  <SortableColumn
                    column={column}
                    cards={cardsIn(column.id, column.cards)}
                    onOpenCard={onOpenCard}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </SortableContext>

          {orphans.length > 0 && (
            // FR-9: cards whose column was deleted concurrently. They can be
            // dragged into a real column; nothing can be dropped here.
            <ColumnFrame
              title={<h2 className="flex-1 px-1 font-semibold">No column</h2>}
              className="border border-dashed"
            >
              {orphans.map((card) => (
                <OrphanCard key={card.id} card={card} onOpen={onOpenCard} />
              ))}
            </ColumnFrame>
          )}

          <Button
            variant="outline"
            onClick={() => store.createColumn("New column")}
            className="shrink-0"
          >
            <Plus /> Add column
          </Button>
        </div>

        <DragOverlay>
          {activeCard && <CardView card={activeCard} preview />}
          {activeColumn && (
            <ColumnFrame
              title={
                <h2 className="flex-1 px-1 font-semibold">
                  {activeColumn.title}
                </h2>
              }
              className="shadow-lg"
            >
              {activeColumn.cards.map((card) => (
                <CardView key={card.id} card={card} preview />
              ))}
            </ColumnFrame>
          )}
        </DragOverlay>
      </DndContext>
    </MotionConfig>
  );
}
