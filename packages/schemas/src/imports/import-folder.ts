import { z } from "zod";

export type ImportFolder = {
  name: string;
  // Entries in this folder and its subfolders.
  count: number;
  // A live project already has this name (top-level folders only).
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
