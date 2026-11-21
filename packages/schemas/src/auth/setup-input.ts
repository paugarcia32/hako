import { z } from "zod";
import { Password } from "../account/password.js";

export const SetupInput = z.object({
  email: z.email(),
  password: Password,
});
export type SetupInput = z.infer<typeof SetupInput>;
