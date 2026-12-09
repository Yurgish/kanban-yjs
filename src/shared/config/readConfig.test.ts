import { describe, expect, it } from "vitest";
import { readConfig } from "./readConfig.ts";
import { DEFAULT_CONFIG } from "./strategyConfig.ts";

describe("readConfig", () => {
  it("falls back to defaults for missing or empty keys", () => {
    expect(readConfig({})).toEqual(DEFAULT_CONFIG);
    expect(readConfig({ order: "" })).toEqual(DEFAULT_CONFIG);
  });

  it("overrides only the given parameter", () => {
    expect(readConfig({ order: "yArray" })).toEqual({
      ...DEFAULT_CONFIG,
      order: "yArray",
    });
  });

  it("rejects unknown variants instead of silently using the default", () => {
    expect(() => readConfig({ order: "yarray" })).toThrow(/Unknown order/);
  });
});
