/** The part of a y-protocols `Awareness` this module uses (a fake in tests). */
export interface AwarenessLike {
  readonly clientID: number;
  getStates(): Map<number, unknown>;
  setLocalState(state: unknown): void;
  setLocalStateField(field: string, value: unknown): void;
  on(event: "change", listener: () => void): unknown;
  off(event: "change", listener: () => void): unknown;
}

export interface Peer<T> {
  readonly clientId: number;
  readonly state: T;
  readonly isSelf: boolean;
}

/**
 * Who is online and what they are doing, as an external store for
 * `useSyncExternalStore` (FR-14). Awareness is a separate channel from the
 * Y.Doc: nothing here is stored or merged, and it vanishes when a client leaves.
 */
export interface Presence<T> {
  /** Same array until a state changes. Holds only states that pass the guard. */
  getSnapshot(): readonly Peer<T>[];
  subscribe(listener: () => void): () => void;
  setLocal(state: T): void;
  setLocalField<K extends keyof T & string>(field: K, value: T[K]): void;
  destroy(): void;
}

/**
 * Wraps awareness without knowing what the states mean. `isState` checks the
 * states of other clients, which may run another version of the app.
 */
export function createPresence<T>(
  awareness: AwarenessLike,
  isState: (value: unknown) => value is T,
): Presence<T> {
  let peers = read();
  const listeners = new Set<() => void>();

  function read(): readonly Peer<T>[] {
    const result: Peer<T>[] = [];
    for (const [clientId, state] of awareness.getStates()) {
      if (!isState(state)) continue;
      result.push({
        clientId,
        state,
        isSelf: clientId === awareness.clientID,
      });
    }
    return result;
  }

  // `change` fires only when a state really changed, unlike the periodic `update`.
  const onChange = () => {
    peers = read();
    for (const listener of listeners) listener();
  };
  awareness.on("change", onChange);

  return {
    getSnapshot: () => peers,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setLocal: (state) => awareness.setLocalState(state),
    setLocalField: (field, value) => awareness.setLocalStateField(field, value),
    destroy: () => {
      awareness.off("change", onChange);
      listeners.clear();
    },
  };
}
