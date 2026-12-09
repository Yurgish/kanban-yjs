import { fileURLToPath } from "node:url";

export const RESULTS_DIR = fileURLToPath(
  new URL("../results/", import.meta.url),
);
/** Each test file writes its rows here; the global teardown merges them. */
export const PARTS_DIR = fileURLToPath(
  new URL("../results/.parts/", import.meta.url),
);
