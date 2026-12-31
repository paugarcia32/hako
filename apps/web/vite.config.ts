import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defaultClientConditions, defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    conditions: ["@hako/source", ...defaultClientConditions],
  },
  server: {
    // `adb reverse` reaches the dev server on 127.0.0.1; Node resolves `localhost` to ::1 on Windows.
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/api": "http://localhost:3000",
      "/mcp": "http://localhost:3000",
    },
  },
});
