import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { yTextStrategy } from "./yText.ts";

function cardIn(doc: Y.Doc, title: string) {
  const entry = doc.getMap<Y.Map<unknown>>("cards").set("c", new Y.Map());
  yTextStrategy.init(entry, "title", title);
  return entry;
}

const sync = (from: Y.Doc, to: Y.Doc) =>
  Y.applyUpdate(to, Y.encodeStateAsUpdate(from));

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
