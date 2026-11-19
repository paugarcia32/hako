import { z } from "zod";

export const ItemGroup = z.object({ key: z.string(), label: z.string() });
export type ItemGroup = z.infer<typeof ItemGroup>;
