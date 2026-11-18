import type { IconName } from "./icon-name.js";

export type SegmentOption = {
  value: string;
  label?: string;
  icon?: IconName;
  count?: number | string;
  ariaLabel?: string;
};
