import { writeFileSync } from "node:fs";
import { summarize } from "../measures/stats.ts";
import type { Environment } from "./env.ts";
import type {
  OutcomeValue,
  ResultRow,
  ScenarioRow,
  SizeRow,
  TimeRow,
} from "./types.ts";

/** Tables ready to paste into report §4.2–4.3. */
export function writeMarkdown(
  file: string,
  environment: Environment,
  rows: readonly ResultRow[],
): void {
  const scenarios = rows.filter((r): r is ScenarioRow => r.kind === "scenario");
  const sizes = rows.filter((r): r is SizeRow => r.kind === "size");
  const times = rows.filter((r): r is TimeRow => r.kind === "time");

  const parts = [
    `# Experiment results, ${environment.date.slice(0, 10)}`,
    "## Environment",
    table(
      ["Parameter", "Value"],
      Object.entries(environment).map(([key, value]) => [
        key,
        Array.isArray(value) ? value.join(", ") : String(value),
      ]),
    ),
    "Fixed clientIDs (A = 1, B = 2) and seeded workloads make sizes and " +
      "scenario outcomes deterministic: they are measured once. Timings are " +
      `the median of ${environment.timedRuns} runs after ` +
      `${environment.warmupRuns} warm-up runs, with IQR and range.`,
    "## Conflict scenarios (PRD §6.1)",
    ...scenarioTables(scenarios),
    "## Document size, bytes, after N operations",
    sizeTable(sizes, "document", (row) => fmtInt(row.bytes)),
    "## Tombstone cost, bytes: N cards created, then all deleted",
    sizeTable(
      sizes,
      "tombstone",
      (row) => `${fmtInt(row.before ?? 0)} → ${fmtInt(row.bytes)}`,
    ),
    "## Offline merge, bytes sent (A→B + B→A), N/2 operations per side",
    sizeTable(sizes, "offline", (row) => fmtInt(row.bytes)),
    "## Merge time, ms: applying B's N operations to A",
    "Cells: median [Q1–Q3] (min–max).",
    timeTable(times),
  ];
  writeFileSync(file, `${parts.join("\n\n")}\n`);
}

function scenarioTables(rows: readonly ScenarioRow[]): string[] {
  const out: string[] = [];
  for (const id of unique(rows.map((row) => row.id))) {
    const group = rows.filter((row) => row.id === id);
    const keys = unique(group.flatMap((row) => Object.keys(row.outcome)));
    out.push(
      `### ${id}: ${group[0].title}`,
      table(
        ["Variant", ...keys],
        group.map((row) => [
          row.variant,
          ...keys.map((k) => cell(row.outcome[k])),
        ]),
      ),
    );
  }
  return out;
}

function sizeTable(
  rows: readonly SizeRow[],
  metric: SizeRow["metric"],
  format: (row: SizeRow) => string,
): string {
  return grid(
    rows.filter((row) => row.metric === metric),
    format,
  );
}

function timeTable(rows: readonly TimeRow[]): string {
  return grid(rows, (row) => {
    const s = summarize(row.samples);
    return `${fmtMs(s.median)} [${fmtMs(s.q1)}–${fmtMs(s.q3)}] (${fmtMs(s.min)}–${fmtMs(s.max)})`;
  });
}

/** Rows: variants; columns: N. */
function grid<T extends { variant: string; n: number }>(
  rows: readonly T[],
  format: (row: T) => string,
): string {
  const ns = unique(rows.map((row) => row.n)).sort((x, y) => x - y);
  return table(
    ["Variant", ...ns.map((n) => `N = ${fmtInt(n)}`)],
    unique(rows.map((row) => row.variant)).map((variant) => [
      variant,
      ...ns.map((n) => {
        const row = rows.find((r) => r.variant === variant && r.n === n);
        return row ? format(row) : "";
      }),
    ]),
  );
}

function table(header: readonly string[], body: readonly string[][]): string {
  const line = (cells: readonly string[]) =>
    `| ${cells.map((c) => c.replaceAll("|", "\\|")).join(" | ")} |`;
  return [line(header), line(header.map(() => "---")), ...body.map(line)].join(
    "\n",
  );
}

function cell(value: OutcomeValue | undefined): string {
  if (value === undefined) return "";
  if (typeof value === "boolean") return value ? "yes" : "no";
  return String(value);
}

const unique = <T>(items: readonly T[]): T[] => [...new Set(items)];
const fmtInt = (value: number) => value.toLocaleString("en-US");
const fmtMs = (value: number) => value.toFixed(3);
