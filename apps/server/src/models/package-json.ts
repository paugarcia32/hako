import { z } from "zod";

export const PackageJson = z.object({ version: z.string().min(1) });
export type PackageJson = z.infer<typeof PackageJson>;
