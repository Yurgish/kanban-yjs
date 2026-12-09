import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

// Experiments run in Node: no browser, no server. Aliases come from tsconfig.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["experiments/**/*.test.ts"],
  },
});
