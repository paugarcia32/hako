import type { JobVisibility } from "./job-visibility.js";
import type { RegisteredHandler } from "./registered-handler.js";

export type JobRegistration = { visibility: JobVisibility; cancellable: boolean } & (
  | { kind: "instance"; handler: RegisteredHandler }
  | {
      kind: "user";
      make(userId: string): RegisteredHandler;
      byUser: Map<string, RegisteredHandler>;
    }
);
