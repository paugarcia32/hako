import type { ExtractedArticle } from "./extracted-article.js";
import type { StrategyName } from "./strategy-name.js";

export type StrategyResult = ExtractedArticle & { via: StrategyName };
