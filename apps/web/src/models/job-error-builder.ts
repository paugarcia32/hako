import type { JobErrorContext } from "./job-error-context.js";
import type { JobErrorText } from "./job-error-text.js";

export type JobErrorBuilder = (context: JobErrorContext) => JobErrorText;
