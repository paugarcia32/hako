import tailwindcss from "@tailwindcss/vite";
import { defaultClientConditions } from "vite";
import { defineConfig } from "wxt";

export default defineConfig({
  srcDir: "src",
  imports: false,
  modules: ["@wxt-dev/module-react"],
  manifestVersion: 3,
  zip: { name: "hako" },
  dev: { server: { port: 3100 } },
  manifest: ({ browser }) => ({
    name: "Hako",
    description: "Save the current page to your Hako server with one click.",
    permissions: ["activeTab", "contextMenus", "storage"],
    optional_host_permissions: ["http://*/*", "https://*/*"],
    action: { default_title: "Save to Hako" },
    commands: {
      "save-page": {
        suggested_key: { default: "Alt+Shift+S" },
        description: "Save the current page to Hako",
      },
    },
    ...(browser === "firefox" && {
      browser_specific_settings: {
        gecko: { id: "extension@hako.local", strict_min_version: "128.0" },
      },
    }),
  }),
  vite: () => ({
    plugins: [tailwindcss()],
    resolve: { conditions: ["@hako/source", ...defaultClientConditions] },
  }),
});
