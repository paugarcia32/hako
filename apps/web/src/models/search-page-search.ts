import { z } from "zod";

export const SearchPageSearch = z.object({ q: z.string().catch("") });
export type SearchPageSearch = z.infer<typeof SearchPageSearch>;
