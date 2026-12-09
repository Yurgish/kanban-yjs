import { strategyVariants } from "@core";
import { afterAll, describe, expect, it } from "vitest";
import { SIZES } from "../config.ts";
import { createPair } from "../harness/createPair.ts";
import { offline } from "../harness/offline.ts";
import { runWorkload } from "../harness/workload.ts";
import { recorder } from "../report/record.ts";
import { documentSize, tombstoneSize } from "./build.ts";

const rec = recorder("measures-size");
afterAll(() => rec.flush());

describe.each(strategyVariants)("document size ($name)", ({ name, config }) => {
  // Sizes depend only on the operations, and those are fixed by the seed and
  // the clientIDs, so one measurement is exact. Check that before trusting it.
  it("is deterministic", () => {
    expect(documentSize(config, 100)).toBe(documentSize(config, 100));
  });

  it.each(SIZES)("after N = %i operations", (n) => {
    const bytes = documentSize(config, n);
    rec.add({ kind: "size", metric: "document", variant: name, n, bytes });
  });

  it.each(SIZES)("tombstones: N = %i cards created, then deleted", (n) => {
    const { before, after } = tombstoneSize(config, n);
    rec.add({
      kind: "size",
      metric: "tombstone",
      variant: name,
      n,
      bytes: after,
      before,
    });
  });

  it.each(SIZES)("offline merge of N = %i operations", (n) => {
    const pair = createPair(config);
    const sent = offline(
      pair,
      (store) => runWorkload(store, n / 2, 1),
      (store) => runWorkload(store, n / 2, 2),
    );
    expect(pair.a.snapshot()).toEqual(pair.b.snapshot());
    rec.add({
      kind: "size",
      metric: "offline",
      variant: name,
      n,
      bytes: sent.aToB + sent.bToA,
    });
  });
});
