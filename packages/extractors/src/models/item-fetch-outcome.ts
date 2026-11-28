import type { LimitedReason } from "./limited-reason.js";
import type { StrategyName } from "./strategy-name.js";
import type { StrategyResult } from "./strategy-result.js";

export type ItemFetchOutcome =
  | { status: "ok"; result: StrategyResult; tried: StrategyName[]; imageCandidates: string[] }
  | {
      status: "limited";
      reason: LimitedReason;
      result: StrategyResult;
      tried: StrategyName[];
      imageCandidates: string[];
    };
