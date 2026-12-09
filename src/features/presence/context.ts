import type { PresenceState } from "@shared";
import type { Peer, Presence } from "@sync";
import { createContext, useContext, useSyncExternalStore } from "react";

/** Awareness of this board. The app creates it and provides it here. */
export const PresenceContext = createContext<Presence<PresenceState> | null>(
  null,
);

/** Everyone online right now, this client included. */
export function usePeers(): readonly Peer<PresenceState>[] {
  const presence = useContext(PresenceContext);
  if (!presence) {
    throw new Error("usePeers must be used inside PresenceContext");
  }
  return useSyncExternalStore(presence.subscribe, presence.getSnapshot);
}
