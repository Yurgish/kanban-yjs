import type { CardView as Card } from "@core";
import { Avatar, Button, cn } from "@ui";
import { Trash2 } from "lucide-react";
import type { ComponentProps } from "react";
import { useBoardStore } from "../context.ts";
import { useMember, useRemoteActivity } from "../hooks/usePresence.ts";
import { EditableText } from "./EditableText.tsx";
import { ActivityLabel, activityOutline } from "./RemoteActivity.tsx";

interface CardViewProps extends ComponentProps<"div"> {
  card: Card;
  /** Static copy for the drag overlay: no editing, no buttons. */
  preview?: boolean;
  onEditingChange?: (editing: boolean) => void;
}

/**
 * The look of a card, shared by the sortable card and the drag overlay.
 * Shows who else is working on it and who changed it last.
 */
export function CardView({
  card,
  preview = false,
  onEditingChange,
  className,
  style,
  ...rest
}: CardViewProps) {
  const store = useBoardStore();
  const remote = useRemoteActivity(card.id);
  const lastEditor = useMember(card.lastEditedBy);
  const showRemote = !preview && remote.length > 0;
  return (
    <div
      {...rest}
      style={showRemote ? { ...style, ...activityOutline(remote) } : style}
      className={cn(
        "group relative rounded-lg border bg-card p-2 text-sm shadow-xs",
        preview && "cursor-grabbing shadow-lg",
        className,
      )}
    >
      {showRemote && <ActivityLabel activities={remote} />}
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
        <div className="mt-1 flex items-end gap-1">
          <EditableText
            value={card.description}
            label="card description"
            placeholder="Add description…"
            multiline
            allowEmpty
            onCommit={(text) => store.editDescription(card.id, text)}
            onEditingChange={onEditingChange}
            className="flex-1 text-muted-foreground"
          />
          {lastEditor && (
            <Avatar
              name={lastEditor.name}
              color={lastEditor.color}
              size="sm"
              title={`Last edited by ${lastEditor.name}`}
            />
          )}
        </div>
      )}
    </div>
  );
}
