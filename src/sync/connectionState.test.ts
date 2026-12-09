import { describe, expect, it, vi } from "vitest";
import { createConnection, type ProviderLike } from "./connectionState.ts";

/** Stands in for WebsocketProvider: tests set its fields and fire its events. */
function fakeProvider() {
  const handlers = new Map<string, Set<() => void>>();
  const provider = {
    wsconnected: false,
    synced: false,
    on: (event: string, fn: () => void) => {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)?.add(fn);
    },
    off: (event: string, fn: () => void) => handlers.get(event)?.delete(fn),
    connect: vi.fn(),
    disconnect: vi.fn(),
    emit: (event: "status" | "sync") => {
      for (const fn of [...(handlers.get(event) ?? [])]) fn();
    },
  };
  return provider satisfies ProviderLike;
}

describe("createConnection", () => {
  it("goes connecting → syncing → online", () => {
    const provider = fakeProvider();
    const connection = createConnection(provider);
    expect(connection.getSnapshot().status).toBe("connecting");

    provider.wsconnected = true;
    provider.emit("status");
    expect(connection.getSnapshot().status).toBe("syncing");

    provider.synced = true;
    provider.emit("sync");
    expect(connection.getSnapshot().status).toBe("online");
  });

  it("goes offline on request and reconnects on request", () => {
    const provider = fakeProvider();
    const connection = createConnection(provider);
    connection.goOffline();
    expect(provider.disconnect).toHaveBeenCalledOnce();
    expect(connection.getSnapshot().status).toBe("offline");

    connection.goOnline();
    expect(provider.connect).toHaveBeenCalledOnce();
    expect(connection.getSnapshot().status).toBe("connecting");
  });

  it("keeps the snapshot and stays quiet while the status is unchanged", () => {
    const provider = fakeProvider();
    const connection = createConnection(provider);
    const first = connection.getSnapshot();
    const listener = vi.fn();
    connection.subscribe(listener);

    provider.emit("status"); // a failed retry: still connecting
    expect(connection.getSnapshot()).toBe(first);
    expect(listener).not.toHaveBeenCalled();
  });

  it("runs onFirstSync once, after the first sync", () => {
    const provider = fakeProvider();
    const connection = createConnection(provider);
    const fn = vi.fn();
    connection.onFirstSync(fn);

    provider.emit("sync"); // not synced yet
    expect(fn).not.toHaveBeenCalled();
    provider.synced = true;
    provider.emit("sync");
    provider.emit("sync");
    expect(fn).toHaveBeenCalledOnce();
  });
});
