import { z } from "zod";

export const SignInMethodsResponse = z.object({ password: z.boolean(), oidc: z.boolean() });
export type SignInMethodsResponse = z.infer<typeof SignInMethodsResponse>;
