import { z } from "zod";
import { maxSearchQueryLength } from "../items/item-list-query.js";

export const SmartViewQuery = z.string().max(maxSearchQueryLength);
export type SmartViewQuery = z.infer<typeof SmartViewQuery>;
