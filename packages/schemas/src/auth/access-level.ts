import { z } from "zod";

export const accessLevels = ["read", "add", "reorganize"] as const;

export const AccessLevel = z.enum(accessLevels);
export type AccessLevel = z.infer<typeof AccessLevel>;
