export const tagStatuses = ["confirmed", "suggested"] as const;
export type TagStatus = (typeof tagStatuses)[number];
