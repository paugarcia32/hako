import type { LimitedReason } from "./limited-reason.js";
import type { StrategyName } from "./strategy-name.js";
import type { StrategyResult } from "./strategy-result.js";

// `imageCandidates`: absolute http(s) image URLs, best first, without duplicates.
export type ItemFetchOutcome =
  | { status: "ok"; result: StrategyResult; tried: StrategyName[]; imageCandidates: string[] }
  // Nothing gave the real content; `result` is the best of what was found.
  | {
      status: "limited";
      reason: LimitedReason;
      result: StrategyResult;
      tried: StrategyName[];
      imageCandidates: string[];
    };
