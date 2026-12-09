import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import os from "node:os";
import { OFFLINE_OPS, SIZES, TIMED_RUNS, WARMUP_RUNS } from "../config.ts";

/** Recorded with every run, so results can be compared and reproduced. */
export function describeEnvironment() {
  return {
    date: new Date().toISOString(),
    commit: gitCommit(),
    cpu: os.cpus()[0]?.model.trim() ?? "unknown",
    cores: os.cpus().length,
    os: `${os.type()} ${os.release()} (${os.arch()})`,
    node: process.version,
    yjs: packageVersion("yjs"),
    sizes: SIZES,
    warmupRuns: WARMUP_RUNS,
    timedRuns: TIMED_RUNS,
    offlineOps: OFFLINE_OPS,
  };
}

export type Environment = ReturnType<typeof describeEnvironment>;

function packageVersion(name: string): string {
  const file = `node_modules/${name}/package.json`;
  return (JSON.parse(readFileSync(file, "utf8")) as { version: string })
    .version;
}

/** Short commit hash, with "+dirty" when there are uncommitted changes. */
function gitCommit(): string {
  try {
    const git = (...args: string[]) =>
      execFileSync("git", args, { encoding: "utf8" }).trim();
    const dirty = git("status", "--porcelain") !== "";
    return git("rev-parse", "--short", "HEAD") + (dirty ? "+dirty" : "");
  } catch {
    return "unknown";
  }
}
