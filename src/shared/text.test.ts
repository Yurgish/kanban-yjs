import { describe, expect, it } from "vitest";
import { diffText, mapSelection } from "./text.ts";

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

describe("mapSelection", () => {
  const caret = (offset: number) => ({ start: offset, end: offset });

  it("shifts the caret when a peer types before it", () => {
    // "Hello |world" → peer inserts "big " at 0.
    expect(mapSelection("Hello world", "big Hello world", caret(6))).toEqual(
      caret(10),
    );
  });

  it("shifts the caret back when a peer deletes before it", () => {
    expect(mapSelection("Hello world", "world", caret(8))).toEqual(caret(2));
  });

  it("keeps the caret when the change is after it", () => {
    expect(mapSelection("Hello world", "Hello world!!", caret(5))).toEqual(
      caret(5),
    );
  });

  it("moves a caret inside a replaced range to the end of the insert", () => {
    expect(mapSelection("Hello world", "Hello there", caret(8))).toEqual(
      caret(11),
    );
  });

  it("maps both ends of a selection", () => {
    // Select "world", peer prepends "Oh, ".
    expect(
      mapSelection("Hello world", "Oh, Hello world", { start: 6, end: 11 }),
    ).toEqual({ start: 10, end: 15 });
  });

  it("counts an emoji as two UTF-16 units", () => {
    expect(mapSelection("ab", "😀ab", caret(1))).toEqual(caret(3));
  });
});
