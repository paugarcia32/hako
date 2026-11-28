import type { ReactNode } from "react";
import type { IconName } from "./icon-name.js";
import type { ToastAction } from "./toast-action.js";
import type { ToastTone } from "./toast-tone.js";

export type ToastMessage = {
  message: ReactNode;
  tone?: ToastTone;
  icon?: IconName;
  action?: ToastAction;
  secondaryAction?: ToastAction;
  duration?: number;
};
