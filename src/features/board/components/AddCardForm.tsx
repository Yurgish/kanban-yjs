import type { ColumnId } from "@shared";
import { Input } from "@ui";
import { useState } from "react";
import { useBoardStore } from "../context.ts";

/** Type a title and press Enter to add a card at the end of the column. */
export function AddCardForm({ columnId }: { columnId: ColumnId }) {
  const store = useBoardStore();
  const [title, setTitle] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = title.trim();
        if (!trimmed) return;
        store.createCard(columnId, trimmed);
        setTitle("");
      }}
    >
      <Input
        aria-label="New card title"
        placeholder="+ Add card"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        className="h-8 border-dashed bg-transparent shadow-none"
      />
    </form>
  );
}
