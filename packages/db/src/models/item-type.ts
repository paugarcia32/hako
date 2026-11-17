export const itemTypes = ["link", "article"] as const;
export type ItemType = (typeof itemTypes)[number];
