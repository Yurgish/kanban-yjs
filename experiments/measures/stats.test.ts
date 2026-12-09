import { describe, expect, it } from "vitest";
import { summarize } from "./stats.ts";

describe("summarize", () => {
  it("computes median, quartiles and range", () => {
    expect(summarize([5, 1, 4, 2, 3])).toEqual({
      n: 5,
      median: 3,
      q1: 2,
      q3: 4,
      iqr: 2,
      min: 1,
      max: 5,
    });
  });

  it("interpolates between ranks", () => {
    const { median, q1, q3 } = summarize([1, 2, 3, 4]);
    expect([q1, median, q3]).toEqual([1.75, 2.5, 3.25]);
  });

  it("rejects an empty sample", () => {
    expect(() => summarize([])).toThrow();
  });
});
