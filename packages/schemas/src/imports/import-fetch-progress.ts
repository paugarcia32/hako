import { z } from "zod";

const count = z.number().int().nonnegative();

// The fetch jobs of the imported items (the import's batch).
export const ImportFetchProgress = z.object({
  total: count,
  active: count,
  done: count,
  failed: count,
});
export type ImportFetchProgress = z.infer<typeof ImportFetchProgress>;
