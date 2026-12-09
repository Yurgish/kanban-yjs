import type { BoardSnapshot, BoardStore } from "@core";
import type { PresenceState } from "@shared";
import type { Peer, Presence } from "@sync";
import { createContext, useContext, useSyncExternalStore } from "react";

export interface CardEditorDeps {
  readonly store: BoardStore;
  /** Optional: without it the editor works, just without "who is editing". */
  readonly presence: Presence<PresenceState> | null;
}

/** The app provides the same store and presence the board uses. */
export const CardEditorContext = createContext<CardEditorDeps | null>(null);

export function useCardEditorDeps(): CardEditorDeps {
  const deps = useContext(CardEditorContext);
  if (!deps) {
    throw new Error("useCardEditorDeps must be used inside CardEditorContext");
  }
  return deps;
}

export function useSnapshot(store: BoardStore): BoardSnapshot {
  return useSyncExternalStore(store.subscribe, store.snapshot);
}

const NO_PEERS: readonly Peer<PresenceState>[] = [];
const noSubscribe = () => () => {};
const noPeers = () => NO_PEERS;

export function usePeers(
  presence: Presence<PresenceState> | null,
): readonly Peer<PresenceState>[] {
  return useSyncExternalStore(
    presence?.subscribe ?? noSubscribe,
    presence?.getSnapshot ?? noPeers,
  );
}
