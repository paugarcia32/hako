import { z } from "zod";

export type ImportFolder = {
  name: string;
  count: number;
  existingProject?: boolean;
  children: ImportFolder[];
};

export const ImportFolder: z.ZodType<ImportFolder> = z.lazy(() =>
  z.object({
    name: z.string(),
    count: z.number().int().nonnegative(),
    existingProject: z.boolean().optional(),
    children: z.array(ImportFolder),
  }),
);
