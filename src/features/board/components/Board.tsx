import type { CardView as Card, ColumnView } from "@core";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import {
  horizontalListSortingStrategy,
  SortableContext,
} from "@dnd-kit/sortable";
import type { CardId } from "@shared";
import { Button } from "@ui";
import { Plus } from "lucide-react";
import { useMemo } from "react";
import { useBoardStore } from "../context.ts";
import { useBoardDnd } from "../dnd/useBoardDnd.ts";
import { useBoard } from "../hooks/useBoard.ts";
import { useReportActivity } from "../hooks/usePresence.ts";
import { CardView } from "./CardView.tsx";
import { ColumnFrame, SortableColumn } from "./SortableColumn.tsx";

/**
 * The board. While a drag is in progress it renders the local draft layout;
 * otherwise it renders the snapshot from the store.
 */
export function Board() {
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
    return map;
  }, [snapshot]);

  const cardsOf = (column: ColumnView): readonly Card[] =>
    draft
      ? (draft.cards.get(column.id) ?? []).flatMap(
          (id) => cardsById.get(id) ?? [],
        )
      : column.cards;

  const activeCard = active?.kind === "card" ? cardsById.get(active.id) : null;
  const activeColumn =
    active?.kind === "column"
      ? snapshot.columns.find((column) => column.id === active.id)
      : null;

  return (
    <DndContext {...dndContextProps}>
      <div className="flex min-h-0 flex-1 items-start gap-3 overflow-x-auto p-4">
        <SortableContext
          items={snapshot.columns.map((column) => column.id)}
          strategy={horizontalListSortingStrategy}
        >
          {snapshot.columns.map((column) => (
            <SortableColumn
              key={column.id}
              column={column}
              cards={cardsOf(column)}
            />
          ))}
        </SortableContext>

        {snapshot.orphans.length > 0 && (
          // FR-9: cards whose column was deleted concurrently. Not draggable
          // yet: a single client cannot produce them (stage 3).
          <ColumnFrame
            title={<h2 className="flex-1 px-1 font-semibold">No column</h2>}
            className="border border-dashed"
          >
            {snapshot.orphans.map((card) => (
              <CardView key={card.id} card={card} />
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
  );
}
