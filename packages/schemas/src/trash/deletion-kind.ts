import { z } from "zod";

export const deletionKinds = ["items", "project"] as const;

export const DeletionKind = z.enum(deletionKinds);
export type DeletionKind = z.infer<typeof DeletionKind>;
