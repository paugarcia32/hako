import { ItemStatus } from "@hako/schemas";
import { z } from "zod";

export const StatusSearch = z.object({ status: ItemStatus.optional().catch(undefined) });
export type StatusSearch = z.infer<typeof StatusSearch>;
