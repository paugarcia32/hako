import { z } from "zod";
import { TrashRetentionDays } from "./trash-retention-days.js";

export const AppSettings = z.object({ trashRetentionDays: TrashRetentionDays });
export type AppSettings = z.infer<typeof AppSettings>;
