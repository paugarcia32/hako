import { z } from "zod";

export const UndoResponse = z.object({ operationId: z.string() });
export type UndoResponse = z.infer<typeof UndoResponse>;
