import { z } from "zod";

export const deletionKinds = ["items"] as const;

export const DeletionKind = z.enum(deletionKinds);
export type DeletionKind = z.infer<typeof DeletionKind>;
