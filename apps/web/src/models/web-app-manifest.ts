import { z } from "zod";

export const WebAppManifest = z.object({
  icons: z.array(z.object({ src: z.string(), sizes: z.string(), purpose: z.string() })),
  share_target: z.object({
    action: z.string(),
    method: z.string(),
    params: z.record(z.string(), z.string()),
  }),
});
export type WebAppManifest = z.infer<typeof WebAppManifest>;
