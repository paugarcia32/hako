export const itemTypes = ["link"] as const;
export type ItemType = (typeof itemTypes)[number];
