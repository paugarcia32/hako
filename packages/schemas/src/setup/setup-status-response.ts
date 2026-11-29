import { z } from "zod";

export const SetupStatusResponse = z.object({
  needsSetup: z.boolean(),
  // Anyone may create an account, without an invite.
  signupOpen: z.boolean(),
});
export type SetupStatusResponse = z.infer<typeof SetupStatusResponse>;
