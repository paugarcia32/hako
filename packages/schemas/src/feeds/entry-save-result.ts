import { z } from "zod";

export const EntrySaveResult = z.enum(["created", "existing", "restored"]);
export type EntrySaveResult = z.infer<typeof EntrySaveResult>;
