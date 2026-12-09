/**
 * Sizes and repetitions of the measurements (PRD §6.2). Change them here;
 * every value is written into the results with the run.
 */
export const SIZES = [100, 1_000, 10_000] as const;
/** Untimed runs before measuring, so the JIT has compiled the hot paths. */
export const WARMUP_RUNS = 3;
export const TIMED_RUNS = 10;
/** Operations per side in E8 (long offline work, then one merge). */
export const OFFLINE_OPS = 200;
