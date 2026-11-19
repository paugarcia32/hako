export const trashRetentions = [7, 30, 90, "never"] as const;

export type TrashRetention = (typeof trashRetentions)[number];
