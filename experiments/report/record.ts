import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PARTS_DIR } from "./paths.ts";
import type { ResultRow } from "./types.ts";

/**
 * Collects the rows of one test file. Vitest runs files in separate workers,
 * so each file writes its own fragment and the global teardown merges them.
 * Call `flush` in `afterAll`.
 */
export function recorder(file: string) {
  const rows: ResultRow[] = [];
  return {
    add(row: ResultRow): void {
      rows.push(row);
    },
    flush(): void {
      mkdirSync(PARTS_DIR, { recursive: true });
      writeFileSync(join(PARTS_DIR, `${file}.json`), JSON.stringify(rows));
    },
  };
}
