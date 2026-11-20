import type { FetchJson } from "./fetch-json.js";
import type { StrategyName } from "./strategy-name.js";
import type { StrategyResult } from "./strategy-result.js";

// A public, documented way to read one site (oEmbed, an official API). Tried before the page.
export type SiteAdapter = {
  name: StrategyName;
  matches(url: URL): boolean;
  // undefined: the site has nothing better than the page for this URL.
  run(url: URL, fetchJson: FetchJson): Promise<StrategyResult | undefined>;
};
