import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { conditions: ["@hako/source"] },
  ssr: { resolve: { conditions: ["@hako/source"] } },
  test: { environment: "node", testTimeout: 30_000 },
});
