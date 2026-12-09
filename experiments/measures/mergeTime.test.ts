import { strategyVariants } from "@core";
import { afterAll, describe, it } from "vitest";
import * as Y from "yjs";
import { SIZES, TIMED_RUNS, WARMUP_RUNS } from "../config.ts";
import { createPair } from "../harness/createPair.ts";
import { runWorkload } from "../harness/workload.ts";
import { recorder } from "../report/record.ts";

const rec = recorder("measures-mergeTime");
afterAll(() => rec.flush());

describe.each(strategyVariants)("merge time ($name)", ({ name, config }) => {
  it.each(SIZES)("N = %i operations on each side", (n) => {
    // Both replicas work apart; the update B sends is what A has to merge.
    const { a, b } = createPair(config);
    runWorkload(a, n, 1);
    runWorkload(b, n, 2);
    const stateA = Y.encodeStateAsUpdate(a.doc);
    const fromB = Y.encodeStateAsUpdate(b.doc, Y.encodeStateVector(a.doc));

    const samples: number[] = [];
    for (let run = 0; run < WARMUP_RUNS + TIMED_RUNS; run++) {
      const doc = new Y.Doc();
      Y.applyUpdate(doc, stateA); // a fresh copy of A, not timed
      const start = performance.now();
      Y.applyUpdate(doc, fromB);
      const time = performance.now() - start;
      if (run >= WARMUP_RUNS) samples.push(time);
    }
    rec.add({
      kind: "time",
      metric: "merge",
      variant: name,
      n,
      samples,
      updateBytes: fromB.length,
    });
  });
});
