import type {
  Activity,
  CardId,
  ColumnId,
  PresenceState,
  UserProfile,
} from "@shared";
import type { Peer } from "@sync";
import { useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { BoardPresenceContext } from "../context.ts";
import { useBoard } from "./useBoard.ts";

const NO_PEERS: readonly Peer<PresenceState>[] = [];
const noSubscribe = () => () => {};
const noPeers = () => NO_PEERS;

/**
 * Publishes what this user is doing (editing or dragging an item). It goes
 * through awareness, not the Y.Doc, so the "write only on drop" rule holds.
 */
export function useReportActivity(): (activity: Activity) => void {
  const presence = useContext(BoardPresenceContext);
  return useCallback(
    (activity: Activity) => presence?.setLocalField("activity", activity),
    [presence],
  );
}

export interface RemoteActivity {
  readonly user: UserProfile;
  readonly kind: NonNullable<Activity>["kind"];
}

/** Other users working on this card or column right now. */
export function useRemoteActivity(
  itemId: CardId | ColumnId,
): readonly RemoteActivity[] {
  const presence = useContext(BoardPresenceContext);
  const peers = useSyncExternalStore(
    presence?.subscribe ?? noSubscribe,
    presence?.getSnapshot ?? noPeers,
  );
  return useMemo(
    () =>
      peers.flatMap(({ state, isSelf }) =>
        !isSelf && state.activity?.itemId === itemId
          ? [{ user: state.user, kind: state.activity.kind }]
          : [],
      ),
    [peers, itemId],
  );
}

/** Name and color of a member by user id (e.g. a card's last editor). */
export function useMember(id: string | null) {
  const { members } = useBoard();
  return id === null ? undefined : members.get(id);
}
