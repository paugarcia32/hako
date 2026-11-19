import type { SmartViewColor, SmartViewIcon } from "@hako/schemas";

export type SmartViewFormValues = {
  name: string;
  icon: SmartViewIcon;
  color: SmartViewColor;
  query: string;
};
