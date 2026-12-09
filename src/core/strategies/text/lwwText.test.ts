import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { lwwTextStrategy } from "./lwwText.ts";

const sync = (from: Y.Doc, to: Y.Doc) =>
  Y.applyUpdate(to, Y.encodeStateAsUpdate(from));

function pair(title: string) {
  const a = new Y.Doc();
  a.clientID = 1;
  const entryA = a.getMap<Y.Map<unknown>>("cards").set("c", new Y.Map());
  lwwTextStrategy.init(entryA, "title", title);
  const b = new Y.Doc();
  b.clientID = 2;
  sync(a, b);
  const entryB = b.getMap<Y.Map<unknown>>("cards").get("c");
  if (!entryB) throw new Error("card not synced");
  return { a, b, entryA, entryB };
}

describe("lwwTextStrategy", () => {
  it("stores, reads and replaces a plain string", () => {
    const { entryA } = pair("Hello");
    expect(entryA.get("title")).toBe("Hello");
    lwwTextStrategy.replace(entryA, "title", "Hello world");
    expect(lwwTextStrategy.read(entryA, "title")).toBe("Hello world");
  });

  it("keeps only one of two concurrent edits, the same on both replicas", () => {
    const { a, b, entryA, entryB } = pair("Hello world");
    lwwTextStrategy.replace(entryA, "title", "Hello big world");
    lwwTextStrategy.replace(entryB, "title", "Hello world!");
    sync(a, b);
    sync(b, a);

    const merged = lwwTextStrategy.read(entryA, "title");
    expect(lwwTextStrategy.read(entryB, "title")).toBe(merged);
    expect(["Hello big world", "Hello world!"]).toContain(merged);
  });

  it("writes nothing when the value did not change", () => {
    const { a, entryA } = pair("Same");
    let updates = 0;
    a.on("update", () => updates++);
    lwwTextStrategy.replace(entryA, "title", "Same");
    expect(updates).toBe(0);
  });

  it("rejects a document written with Y.Text", () => {
    const entry = new Y.Doc()
      .getMap<Y.Map<unknown>>("cards")
      .set("c", new Y.Map());
    entry.set("title", new Y.Text("x"));
    expect(() => lwwTextStrategy.read(entry, "title")).toThrow(/not a string/);
  });
});
