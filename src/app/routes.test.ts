import { type BoardId, DEFAULT_CONFIG } from "@shared";
import { describe, expect, it } from "vitest";
import { parseBoardPath, storageKey } from "./routes.ts";

describe("parseBoardPath", () => {
  it("reads the board id", () => {
    expect(parseBoardPath("/board/abc123")).toBe("abc123");
    expect(parseBoardPath("/board/abc123/")).toBe("abc123");
  });

  it("rejects other paths", () => {
    for (const path of ["/", "/board", "/board/", "/board/a/b", "/x/abc"]) {
      expect(parseBoardPath(path)).toBeNull();
    }
    expect(parseBoardPath("/board/ABC")).toBeNull();
  });
});

describe("storageKey", () => {
  it("separates boards that run different variants", () => {
    const id = "abc" as BoardId;
    expect(storageKey(id, DEFAULT_CONFIG)).toBe(
      "kanban-yjs/abc/yText-fractional-soft",
    );
    expect(storageKey(id, { ...DEFAULT_CONFIG, order: "yArray" })).not.toBe(
      storageKey(id, DEFAULT_CONFIG),
    );
  });
});
