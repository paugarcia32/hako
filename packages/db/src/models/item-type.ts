export const itemTypes = ["link", "article", "video", "post", "file"] as const;
export type ItemType = (typeof itemTypes)[number];
