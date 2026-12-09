import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { diffText, yTextStrategy } from "./yText.ts";

function cardIn(doc: Y.Doc, title: string) {
  const entry = doc.getMap<Y.Map<unknown>>("cards").set("c", new Y.Map());
  yTextStrategy.init(entry, "title", title);
  return entry;
}

const sync = (from: Y.Doc, to: Y.Doc) =>
  Y.applyUpdate(to, Y.encodeStateAsUpdate(from));

describe("diffText", () => {
  it("replaces only the changed middle", () => {
    expect(diffText("Hello world", "Hello big world")).toEqual({
      start: 6,
      deleteCount: 0,
      insert: "big ",
    });
    expect(diffText("abc", "abc")).toEqual({
      start: 3,
      deleteCount: 0,
      insert: "",
    });
  });

  it("never splits a surrogate pair", () => {
    // 😀 and 😁 share the high surrogate; the diff must replace the whole emoji.
    expect(diffText("a😀b", "a😁b")).toEqual({
      start: 1,
      deleteCount: 2,
      insert: "😁",
    });
  });
});

describe("yTextStrategy", () => {
  it("merges concurrent edits in different places (E1 precondition)", () => {
    const a = new Y.Doc();
    a.clientID = 1;
    const entryA = cardIn(a, "Hello world");
    const b = new Y.Doc();
    b.clientID = 2;
    sync(a, b);
    const entryB = b.getMap<Y.Map<unknown>>("cards").get("c");
    if (!entryB) throw new Error("card not synced");

    yTextStrategy.replace(entryA, "title", "Hello big world");
    yTextStrategy.replace(entryB, "title", "Hello world!");
    sync(a, b);
    sync(b, a);

    expect(yTextStrategy.read(entryA, "title")).toBe("Hello big world!");
    expect(yTextStrategy.read(entryB, "title")).toBe("Hello big world!");
  });
});
