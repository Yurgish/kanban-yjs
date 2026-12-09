import type { CardView } from "@core";
import { activityOn, type CardId } from "@shared";
import {
  Avatar,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ui";
import { Trash2 } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useCardEditorDeps, usePeers, useSnapshot } from "../context.ts";
import { LiveTextField } from "./LiveTextField.tsx";

interface CardEditorDialogProps {
  /** The card to edit; `null` keeps the dialog closed. */
  cardId: CardId | null;
  onClose: () => void;
}

/**
 * Live co-editing of a card's title and description. Each keystroke goes
 * to the store, so with the Y.Text variant two people typing in one field
 * both keep their text; with the LWW variant one of them wins (E1/E2).
 */
export function CardEditorDialog({ cardId, onClose }: CardEditorDialogProps) {
  const { store, presence } = useCardEditorDeps();
  const snapshot = useSnapshot(store);
  const peers = usePeers(presence);

  const card = useMemo(
    () => findCard(snapshot.columns, snapshot.orphans, cardId),
    [snapshot, cardId],
  );
  const editors = cardId ? activityOn(peers, cardId) : [];
  const lastEditor = card?.lastEditedBy
    ? snapshot.members.get(card.lastEditedBy)
    : undefined;

  // A peer deleted the card while it was open.
  useEffect(() => {
    if (cardId && !card) onClose();
  }, [cardId, card, onClose]);

  // Tell peers this card is being edited; the board outlines it for them.
  useEffect(() => {
    if (!cardId || !presence) return;
    presence.setLocalField("activity", { kind: "editing", itemId: cardId });
    return () => presence.setLocalField("activity", null);
  }, [cardId, presence]);

  return (
    <Dialog open={card !== null} onOpenChange={(open) => !open && onClose()}>
      {card && (
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit card</DialogTitle>
            <DialogDescription>
              Changes sync live with everyone on this board.
            </DialogDescription>
          </DialogHeader>

          <LiveTextField
            label="Card title"
            placeholder="Untitled"
            value={card.title}
            onChange={(title) => store.editTitle(card.id, title)}
            className="font-medium"
          />
          <LiveTextField
            label="Card description"
            placeholder="Add a description…"
            multiline
            value={card.description}
            onChange={(text) => store.editDescription(card.id, text)}
          />

          <DialogFooter className="items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {editors.map(({ user }) => (
                <Avatar
                  key={user.id}
                  name={user.name}
                  color={user.color}
                  size="sm"
                  title={`${user.name} is editing`}
                />
              ))}
              {editors.length > 0 && <span>also editing</span>}
              {editors.length === 0 && lastEditor && (
                <span>Last edited by {lastEditor.name}</span>
              )}
            </div>
            <Button
              variant="outline"
              onClick={() => {
                store.deleteCard(card.id);
                onClose();
              }}
            >
              <Trash2 /> Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}

function findCard(
  columns: readonly { readonly cards: readonly CardView[] }[],
  orphans: readonly CardView[],
  id: CardId | null,
): CardView | null {
  if (id === null) return null;
  for (const column of columns) {
    const card = column.cards.find((c) => c.id === id);
    if (card) return card;
  }
  return orphans.find((c) => c.id === id) ?? null;
}
