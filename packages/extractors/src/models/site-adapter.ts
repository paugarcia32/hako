import type { FetchJson } from "./fetch-json.js";
import type { FetchPage } from "./fetch-page.js";
import type { StrategyName } from "./strategy-name.js";
import type { StrategyResult } from "./strategy-result.js";

export type SiteAdapter = {
  name: StrategyName;
  matches(url: URL): boolean;
  run(url: URL, fetchJson: FetchJson, fetchPage: FetchPage): Promise<StrategyResult | undefined>;
};
