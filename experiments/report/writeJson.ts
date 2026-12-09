import { writeFileSync } from "node:fs";
import type { Environment } from "./env.ts";
import type { ResultRow } from "./types.ts";

/** Everything raw, including every timing sample, for later analysis. */
export function writeJson(
  file: string,
  environment: Environment,
  rows: readonly ResultRow[],
): void {
  writeFileSync(file, `${JSON.stringify({ environment, rows }, null, 2)}\n`);
}
