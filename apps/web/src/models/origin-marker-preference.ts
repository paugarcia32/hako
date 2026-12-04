import { z } from "zod";

export const OriginMarkerPreference = z.object({ extension: z.boolean(), agents: z.boolean() });
export type OriginMarkerPreference = z.infer<typeof OriginMarkerPreference>;
