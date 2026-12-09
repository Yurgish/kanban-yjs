import type { CardView as Card } from "@core";
import { Avatar, Button, cn } from "@ui";
import { Trash2 } from "lucide-react";
import { motion } from "motion/react";
import type { ComponentProps } from "react";
import { useBoardStore } from "../context.ts";
import { useMember, useRemoteActivity } from "../hooks/usePresence.ts";
import { useRemoteChangeFlash } from "../hooks/useRemoteChangeFlash.ts";
import { FLASH_SECONDS } from "../motion/transitions.ts";
import { ActivityLabel, activityOutline } from "./RemoteActivity.tsx";

interface CardViewProps extends ComponentProps<"div"> {
  card: Card;
  /** Static copy for the drag overlay: no buttons, no highlights. */
  preview?: boolean;
}

/**
 * The look of a card, shared by the board and the drag overlay. Text is
 * edited in the card editor (click the card); here it is only shown, with
 * who is working on the card, who changed it last, and a flash when a peer
 * changes it (FR-8).
 */
export function CardView({
  card,
  preview = false,
  className,
  style,
  ...rest
}: CardViewProps) {
  const store = useBoardStore();
  const remote = useRemoteActivity(card.id);
  const lastEditor = useMember(card.lastEditedBy);
  const flash = useRemoteChangeFlash(card.id);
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
      {!preview && flash > 0 && lastEditor && (
        // A new key remounts the overlay, so every peer change replays it.
        <motion.span
          key={flash}
          aria-hidden
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: FLASH_SECONDS, ease: "easeOut" }}
          style={{
            boxShadow: `0 0 0 2px ${lastEditor.color}`,
            backgroundColor: `${lastEditor.color}1a`,
          }}
          className="pointer-events-none absolute inset-0 rounded-lg"
        />
      )}

      <div className="flex items-start gap-1">
        <p
          className={cn(
            "flex-1 px-1 font-medium break-words",
            !card.title && "text-muted-foreground italic",
          )}
        >
          {card.title || "Untitled"}
        </p>
        {!preview && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete card"
            onClick={(event) => {
              event.stopPropagation(); // not a click that opens the card
              store.deleteCard(card.id);
            }}
            onPointerDown={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
            className="size-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          >
            <Trash2 />
          </Button>
        )}
      </div>

      {(card.description || (!preview && lastEditor)) && (
        <div className="mt-1 flex items-end gap-1">
          <p className="line-clamp-3 flex-1 px-1 whitespace-pre-wrap break-words text-muted-foreground">
            {card.description}
          </p>
          {!preview && lastEditor && (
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
