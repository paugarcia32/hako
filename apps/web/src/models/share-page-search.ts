import { z } from "zod";

const sharedField = z.string().optional().catch(undefined);

export const SharePageSearch = z.object({
  title: sharedField,
  text: sharedField,
  url: sharedField,
  pending: z.uuid().optional().catch(undefined),
});
export type SharePageSearch = z.infer<typeof SharePageSearch>;
