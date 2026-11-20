import type { LimitedReason } from "./limited-reason.js";
import type { StrategyName } from "./strategy-name.js";
import type { StrategyResult } from "./strategy-result.js";

export type ItemFetchOutcome =
  | { status: "ok"; result: StrategyResult; tried: StrategyName[] }
  // Nothing gave the real content; `result` is the best of what was found.
  | { status: "limited"; reason: LimitedReason; result: StrategyResult; tried: StrategyName[] };
