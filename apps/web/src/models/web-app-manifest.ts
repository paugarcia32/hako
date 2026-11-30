import { z } from "zod";

export const WebAppManifest = z.object({
  icons: z.array(z.object({ src: z.string(), sizes: z.string(), purpose: z.string() })),
  shortcuts: z.array(z.object({ name: z.string(), url: z.string() })),
  share_target: z.object({
    action: z.string(),
    method: z.string(),
    enctype: z.string(),
    params: z.object({
      title: z.string(),
      text: z.string(),
      url: z.string(),
      files: z.array(z.object({ name: z.string(), accept: z.array(z.string()) })),
    }),
  }),
});
export type WebAppManifest = z.infer<typeof WebAppManifest>;
