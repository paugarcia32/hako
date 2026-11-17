import { z } from "zod";

export const QueryStatus = z.enum(["inbox", "read", "archived"]);
export type QueryStatus = z.infer<typeof QueryStatus>;
