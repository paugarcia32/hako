import type { ThemeOption } from "../models/theme-option.js";

export const themeOptions: ThemeOption[] = [
  { choice: "light", label: "Light" },
  { choice: "dark", label: "Dark" },
  { choice: "system", label: "System", hint: "Follows your device" },
];
