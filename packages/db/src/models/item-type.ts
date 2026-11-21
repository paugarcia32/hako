export const itemTypes = ["link", "article", "file"] as const;
export type ItemType = (typeof itemTypes)[number];
