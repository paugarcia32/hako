import type { Repositories } from "@hako/db";

// Keep the target's domain state in sync when the user acts on a job. They run inside the
// action's transaction, so they write through `repos`.
export type JobHooks<T> = {
  onRetry?(payload: T, repos: Repositories): void;
  onCancel?(payload: T, repos: Repositories): void;
  onDismiss?(payload: T, repos: Repositories): void;
};
