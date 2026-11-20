import type { JobError } from "@hako/schemas";

export type JobErrorContext = {
  error: JobError;
  host: string | undefined;
  status: number | undefined;
  site: string;
};
