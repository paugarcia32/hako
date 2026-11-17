export const itemStatuses = ["inbox", "read", "archived"] as const;
export type ItemStatus = (typeof itemStatuses)[number];
