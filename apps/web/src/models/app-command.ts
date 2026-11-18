import type { IconName } from "@hako/ui";

export type AppCommand = {
  id: string;
  label: string;
  group: string;
  icon?: IconName;
  hint?: string;
  keys?: string;
  run(): void;
};
