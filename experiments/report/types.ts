/** One recorded value of a scenario outcome: kept short for a table cell. */
export type OutcomeValue = string | number | boolean;

/** E1–E8: what happened under one strategy variant. */
export interface ScenarioRow {
  readonly kind: "scenario";
  readonly id: string;
  readonly title: string;
  readonly variant: string;
  readonly outcome: Readonly<Record<string, OutcomeValue>>;
}

/** A deterministic size in bytes (PRD §6.2). */
export interface SizeRow {
  readonly kind: "size";
  readonly metric: "document" | "tombstone" | "offline";
  readonly variant: string;
  readonly n: number;
  readonly bytes: number;
  /** For the tombstone metric: size before the deletions. */
  readonly before?: number;
}

/** Repeated timings in ms; the report computes the statistics. */
export interface TimeRow {
  readonly kind: "time";
  readonly metric: "merge";
  readonly variant: string;
  readonly n: number;
  readonly samples: readonly number[];
  readonly updateBytes: number;
}

export type ResultRow = ScenarioRow | SizeRow | TimeRow;
