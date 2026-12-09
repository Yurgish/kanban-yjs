import { mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { describeEnvironment } from "./env.ts";
import { PARTS_DIR, RESULTS_DIR } from "./paths.ts";
import type { ResultRow } from "./types.ts";
import { writeJson } from "./writeJson.ts";
import { writeMarkdown } from "./writeMarkdown.ts";

/** Starts every run with no fragments left over from an earlier one. */
export function setup(): void {
  rmSync(PARTS_DIR, { recursive: true, force: true });
}

/**
 * Merges the fragments of all test files into `results/<date>.json` and
 * `.md` (PRD §6.3). A later run on the same day replaces them.
 */
export function teardown(): void {
  let files: string[];
  try {
    files = readdirSync(PARTS_DIR)
      .filter((f) => f.endsWith(".json"))
      .sort();
  } catch {
    return; // nothing recorded, e.g. a filtered run
  }
  const rows = files.flatMap(
    (file) =>
      JSON.parse(readFileSync(join(PARTS_DIR, file), "utf8")) as ResultRow[],
  );
  const environment = describeEnvironment();
  const date = localDate();
  mkdirSync(RESULTS_DIR, { recursive: true });
  writeJson(join(RESULTS_DIR, `${date}.json`), environment, rows);
  writeMarkdown(join(RESULTS_DIR, `${date}.md`), environment, rows);
  rmSync(PARTS_DIR, { recursive: true, force: true });
}

function localDate(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
