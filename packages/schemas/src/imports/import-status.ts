import { z } from "zod";

export const importStatuses = [
  "reading",
  "ready",
  "running",
  "done",
  "failed",
  "cancelled",
] as const;
export const ImportStatus = z.enum(importStatuses);
export type ImportStatus = z.infer<typeof ImportStatus>;
