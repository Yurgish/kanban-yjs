import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { hardDeleteStrategy } from "./hard.ts";

const sync = (from: Y.Doc, to: Y.Doc) =>
  Y.applyUpdate(to, Y.encodeStateAsUpdate(from));

const cardsOf = (doc: Y.Doc) => doc.getMap<Y.Map<unknown>>("cards");

describe("hardDeleteStrategy", () => {
  it("removes the entry and cannot restore it", () => {
    const doc = new Y.Doc();
    cardsOf(doc).set("c", new Y.Map());
    hardDeleteStrategy.remove(cardsOf(doc), "c");
    expect(cardsOf(doc).has("c")).toBe(false);
    expect(hardDeleteStrategy.restore(cardsOf(doc), "c")).toBe(false);
  });

  it("loses a concurrent edit of the deleted card (E5 precondition)", () => {
    const a = new Y.Doc();
    a.clientID = 1;
    const entry = cardsOf(a).set("c", new Y.Map());
    entry.set("title", new Y.Text("Task"));
    const b = new Y.Doc();
    b.clientID = 2;
    sync(a, b);

    hardDeleteStrategy.remove(cardsOf(a), "c");
    const text = cardsOf(b).get("c")?.get("title");
    if (!(text instanceof Y.Text)) throw new Error("card not synced");
    text.insert(4, " (edited)");
    sync(a, b);
    sync(b, a);

    expect(cardsOf(a).has("c")).toBe(false);
    expect(cardsOf(b).has("c")).toBe(false);
  });
});
