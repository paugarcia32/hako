import { z } from "zod";

// `code` is stable (`fetch_http_4xx`, `fetch_dns`…, `unknown`); `details` only has safe fields
// such as `httpStatus`, `host` or `timeoutMs`.
export const JobError = z.object({
  code: z.string(),
  details: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});
export type JobError = z.infer<typeof JobError>;
