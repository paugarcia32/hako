import { z } from "zod";

export const importSettingsTabs = ["new", "history"] as const;

export const ImportSettingsSearch = z.object({
  tab: z.enum(importSettingsTabs).optional().catch(undefined),
  import: z.string().min(1).optional().catch(undefined),
});
export type ImportSettingsSearch = z.infer<typeof ImportSettingsSearch>;
