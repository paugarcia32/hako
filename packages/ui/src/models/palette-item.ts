import type { IconName } from "./icon-name.js";

export type PaletteItem = {
  id: string;
  label: string;
  icon?: IconName;
  hint?: string;
  kbd?: string;
  keywords?: string[];
  onSelect(): void;
};
