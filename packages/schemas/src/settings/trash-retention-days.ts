import { z } from "zod";

export const trashRetentionChoices = [7, 30, 90] as const;

// null means the trash is never emptied automatically.
export const TrashRetentionDays = z.union([z.literal(7), z.literal(30), z.literal(90)]).nullable();
export type TrashRetentionDays = z.infer<typeof TrashRetentionDays>;
