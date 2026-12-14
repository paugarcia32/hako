import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { conditions: ["@hako/source"] },
  ssr: { resolve: { conditions: ["@hako/source"] } },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
