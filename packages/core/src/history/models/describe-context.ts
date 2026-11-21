import type { ActivityRecord, Repositories } from "@hako/db";
import type { TargetRef } from "@hako/schemas";
import type { TargetResolver } from "./target-resolver.js";

export type DescribeContext = {
  row: ActivityRecord;
  repos: Repositories;
  ref: TargetResolver;
  // The row's own target, resolved.
  target: TargetRef;
};
