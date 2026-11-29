import { z } from "zod";
import { Password } from "../account/password.js";

export const ResetUserPasswordInput = z.object({ password: Password });
export type ResetUserPasswordInput = z.infer<typeof ResetUserPasswordInput>;
