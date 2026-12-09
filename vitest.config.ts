import { defineConfig } from "vitest/config";

// Everything runs in Node: no browser, no server. Aliases come from tsconfig
// `paths`, resolved natively by Vite. Two projects (inherit the root options):
// - unit: fast tests next to the code (`npm run test`);
// - experiments: scenarios and measurements that write the result files
//   (`npm run experiments`, PRD §6).
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["src/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "experiments",
          include: ["experiments/**/*.test.ts"],
          globalSetup: ["experiments/report/globalSetup.ts"],
          // One file at a time, so other files do not disturb the timings.
          fileParallelism: false,
          testTimeout: 600_000,
        },
      },
    ],
  },
});
