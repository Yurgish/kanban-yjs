export type ConnectionStatus = "offline" | "connecting" | "syncing" | "online";

export interface ConnectionState {
  readonly status: ConnectionStatus;
}

/** The part of the y-websocket provider this module uses (a fake in tests). */
export interface ProviderLike {
  readonly wsconnected: boolean;
  readonly synced: boolean;
  on(event: "status" | "sync", listener: () => void): unknown;
  off(event: "status" | "sync", listener: () => void): unknown;
  connect(): void;
  disconnect(): void;
}

/** Connection status as an external store for `useSyncExternalStore` (FR-13). */
export interface Connection {
  /** Same object until the status changes. */
  getSnapshot(): ConnectionState;
  subscribe(listener: () => void): () => void;
  goOnline(): void;
  goOffline(): void;
  /** Runs `fn` once, after the first full sync with the relay. Returns cancel. */
  onFirstSync(fn: () => void): () => void;
  destroy(): void;
}

/**
 * Derives the status from the provider's fields on every `status`/`sync` event.
 * The events alone are not enough: y-websocket reports "disconnected" only
 * for a connection that was open, while failed retries repeat "connecting".
 */
export function createConnection(provider: ProviderLike): Connection {
  let enabled = true;
  let state: ConnectionState = { status: read() };
  const listeners = new Set<() => void>();

  function read(): ConnectionStatus {
    if (!enabled) return "offline";
    if (!provider.wsconnected) return "connecting";
    return provider.synced ? "online" : "syncing";
  }

  function refresh() {
    const status = read();
    if (status === state.status) return;
    state = { status };
    for (const listener of listeners) listener();
  }

  provider.on("status", refresh);
  provider.on("sync", refresh);

  return {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    goOnline: () => {
      enabled = true;
      provider.connect();
      refresh();
    },
    goOffline: () => {
      enabled = false;
      provider.disconnect();
      refresh();
    },
    onFirstSync: (fn) => {
      if (provider.synced) {
        fn();
        return () => {};
      }
      const onSync = () => {
        if (!provider.synced) return;
        provider.off("sync", onSync);
        fn();
      };
      provider.on("sync", onSync);
      return () => provider.off("sync", onSync);
    },
    destroy: () => {
      provider.off("status", refresh);
      provider.off("sync", refresh);
      listeners.clear();
    },
  };
}
