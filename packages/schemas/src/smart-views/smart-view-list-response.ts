import { z } from "zod";
import { SmartView } from "./smart-view.js";

export const SmartViewListResponse = z.object({ smartViews: z.array(SmartView) });
export type SmartViewListResponse = z.infer<typeof SmartViewListResponse>;
