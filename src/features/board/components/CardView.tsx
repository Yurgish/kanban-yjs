import type { CardView as Card } from "@core";
import { Button, cn } from "@ui";
import { Trash2 } from "lucide-react";
import type { ComponentProps } from "react";
import { useBoardStore } from "../context.ts";
import { EditableText } from "./EditableText.tsx";

interface CardViewProps extends ComponentProps<"div"> {
  card: Card;
  /** Static copy for the drag overlay: no editing, no buttons. */
  preview?: boolean;
  onEditingChange?: (editing: boolean) => void;
}

/** The look of a card, shared by the sortable card and the drag overlay. */
export function CardView({
  card,
  preview = false,
  onEditingChange,
  className,
  ...rest
}: CardViewProps) {
  const store = useBoardStore();
  return (
    <div
      {...rest}
      className={cn(
        "group rounded-lg border bg-card p-2 text-sm shadow-xs",
        preview && "cursor-grabbing shadow-lg",
        className,
      )}
    >
      <div className="flex items-start gap-1">
        {preview ? (
          <p className="flex-1 px-1 font-medium">{card.title}</p>
        ) : (
          <EditableText
            value={card.title}
            label="card title"
            onCommit={(title) => store.editTitle(card.id, title)}
            onEditingChange={onEditingChange}
            className="flex-1 font-medium"
          />
        )}
        {!preview && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete card"
            onClick={() => store.deleteCard(card.id)}
            onKeyDown={(event) => event.stopPropagation()}
            className="size-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          >
            <Trash2 />
          </Button>
        )}
      </div>
      {preview ? (
        card.description && (
          <p className="mt-1 px-1 text-muted-foreground">{card.description}</p>
        )
      ) : (
        <EditableText
          value={card.description}
          label="card description"
          placeholder="Add description…"
          multiline
          allowEmpty
          onCommit={(text) => store.editDescription(card.id, text)}
          onEditingChange={onEditingChange}
          className="mt-1 text-muted-foreground"
        />
      )}
    </div>
  );
}
