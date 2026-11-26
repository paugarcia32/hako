import { z } from "zod";

export const operationKinds = ["save", "note", "tag", "move", "merge", "archive", "other"] as const;

export const OperationKind = z.enum(operationKinds);
export type OperationKind = z.infer<typeof OperationKind>;
