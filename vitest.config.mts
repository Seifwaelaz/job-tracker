import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    environment: "node",
    // Each PGlite instance boots a WASM Postgres; give it room on slow CI runners.
    testTimeout: 30_000,
    hookTimeout: 60_000,
    coverage: {
      provider: "v8",
      include: ["src/lib/**", "src/server/repositories/**"],
      reporter: ["text", "json-summary", "lcov"],
      // CI fails if coverage of the domain logic drops below these.
      thresholds: { statements: 90, branches: 85, functions: 90, lines: 90 },
    },
  },
});
