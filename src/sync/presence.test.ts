import { describe, expect, it } from "vitest";
import { type AwarenessLike, createPresence } from "./presence.ts";

interface State {
  name: string;
  busy: boolean;
}

const isState = (value: unknown): value is State =>
  typeof value === "object" && value !== null && "name" in value;

/** Stands in for y-protocols Awareness; `remote` simulates a peer's update. */
function fakeAwareness(clientID: number) {
  const states = new Map<number, unknown>();
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const fn of listeners) fn();
  };
  const awareness = {
    clientID,
    getStates: () => states,
    setLocalState: (state: unknown) => {
      states.set(clientID, state);
      emit();
    },
    setLocalStateField: (field: string, value: unknown) => {
      states.set(clientID, {
        ...(states.get(clientID) as object),
        [field]: value,
      });
      emit();
    },
    on: (_: "change", fn: () => void) => listeners.add(fn),
    off: (_: "change", fn: () => void) => listeners.delete(fn),
    remote: (id: number, state: unknown) => {
      if (state === null) states.delete(id);
      else states.set(id, state);
      emit();
    },
  };
  return awareness satisfies AwarenessLike;
}

describe("createPresence", () => {
  it("lists self and peers, skipping states that fail the guard", () => {
    const awareness = fakeAwareness(1);
    const presence = createPresence(awareness, isState);
    presence.setLocal({ name: "me", busy: false });
    awareness.remote(2, { name: "peer", busy: false });
    awareness.remote(3, { something: "else" });

    expect(presence.getSnapshot()).toEqual([
      { clientId: 1, state: { name: "me", busy: false }, isSelf: true },
      { clientId: 2, state: { name: "peer", busy: false }, isSelf: false },
    ]);
  });

  it("updates one field and drops peers that left", () => {
    const awareness = fakeAwareness(1);
    const presence = createPresence(awareness, isState);
    presence.setLocal({ name: "me", busy: false });
    awareness.remote(2, { name: "peer", busy: false });
    const before = presence.getSnapshot();

    presence.setLocalField("busy", true);
    awareness.remote(2, null);

    expect(presence.getSnapshot()).not.toBe(before);
    expect(presence.getSnapshot()).toEqual([
      { clientId: 1, state: { name: "me", busy: true }, isSelf: true },
    ]);
  });
});
