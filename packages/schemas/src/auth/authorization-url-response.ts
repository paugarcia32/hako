import { z } from "zod";

// Where the browser goes to sign in with the OpenID Connect provider.
export const AuthorizationUrlResponse = z.object({ url: z.url() });
export type AuthorizationUrlResponse = z.infer<typeof AuthorizationUrlResponse>;
