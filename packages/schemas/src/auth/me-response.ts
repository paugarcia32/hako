import { z } from "zod";
import { AccessLevel } from "./access-level.js";

export const MeResponse = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("user") }),
  z.object({ kind: z.literal("apiKey"), name: z.string(), level: AccessLevel }),
]);
export type MeResponse = z.infer<typeof MeResponse>;
