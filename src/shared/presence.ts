import type { CardId, ColumnId } from "./ids.ts";

/** Who this browser is: a stable id plus a random name and color (no accounts). */
export interface UserProfile {
  readonly id: string;
  readonly name: string;
  readonly color: string;
}

/** What a user is doing right now; shown to peers, never written to the Y.Doc. */
export type Activity = {
  readonly kind: "editing" | "dragging";
  readonly itemId: CardId | ColumnId;
} | null;

/** The awareness state every client publishes. */
export interface PresenceState {
  readonly user: UserProfile;
  readonly activity: Activity;
}

/**
 * Awareness states come from other clients, so they are checked before use:
 * a peer running another version may publish something else.
 */
export function isPresenceState(value: unknown): value is PresenceState {
  if (typeof value !== "object" || value === null) return false;
  const { user, activity } = value as Record<string, unknown>;
  if (typeof user !== "object" || user === null) return false;
  const { id, name, color } = user as Record<string, unknown>;
  return (
    typeof id === "string" &&
    typeof name === "string" &&
    typeof color === "string" &&
    (activity === null ||
      (typeof activity === "object" &&
        activity !== null &&
        "itemId" in activity &&
        "kind" in activity))
  );
}

/** Another user working on an item right now. */
export interface ItemActivity {
  readonly user: UserProfile;
  readonly kind: NonNullable<Activity>["kind"];
}

/**
 * Peers (never this client) whose activity targets `itemId`. Takes the
 * presence snapshot shape, so the board and the card editor share it.
 */
export function activityOn(
  peers: readonly { readonly state: PresenceState; readonly isSelf: boolean }[],
  itemId: string,
): ItemActivity[] {
  return peers.flatMap(({ state, isSelf }) =>
    !isSelf && state.activity?.itemId === itemId
      ? [{ user: state.user, kind: state.activity.kind }]
      : [],
  );
}
