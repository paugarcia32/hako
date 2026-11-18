import type { ReactNode } from "react";
import type { IconName } from "./icon-name.js";

export type MenuEntry =
  | {
      type?: "item";
      label: ReactNode;
      icon?: IconName;
      dot?: string;
      kbd?: string;
      checked?: boolean;
      danger?: boolean;
      disabled?: boolean;
      onSelect(): void;
    }
  | { type: "separator" }
  | { type: "label"; label: ReactNode };
