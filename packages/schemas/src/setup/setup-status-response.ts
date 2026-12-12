import { z } from "zod";

export const SetupStatusResponse = z.object({
  needsSetup: z.boolean(),
  // Anyone may create an account, without an invite.
  signupOpen: z.boolean(),
  // Only when an OpenID Connect provider is configured.
  oidcName: z.string().optional(),
});
export type SetupStatusResponse = z.infer<typeof SetupStatusResponse>;
