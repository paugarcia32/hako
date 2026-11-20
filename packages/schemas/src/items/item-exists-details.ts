import { z } from "zod";

// Details of `409 item_exists`: the item that already has the URL, live or in the trash.
export const ItemExistsDetails = z.object({ id: z.string(), inTrash: z.boolean() });
export type ItemExistsDetails = z.infer<typeof ItemExistsDetails>;
