import { z } from "zod";
import { TrashRetentionDays } from "./trash-retention-days.js";

export const UpdateAppSettings = z.object({ trashRetentionDays: TrashRetentionDays.optional() });
export type UpdateAppSettings = z.infer<typeof UpdateAppSettings>;
