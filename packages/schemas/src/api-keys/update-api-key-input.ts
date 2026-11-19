import { z } from "zod";

export const UpdateApiKeyInput = z.object({ canDelete: z.boolean() });
export type UpdateApiKeyInput = z.infer<typeof UpdateApiKeyInput>;
