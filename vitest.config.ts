import { defineConfig } from "vitest/config";

// Unit tests (src) and experiments run in Node: no browser, no server.
// Aliases come from tsconfig `paths`, resolved natively by Vite.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "experiments/**/*.test.ts"],
  },
});
