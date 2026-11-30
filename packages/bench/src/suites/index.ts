import type { BenchSuite } from "../models/bench-suite.js";
import { itemsListSuite } from "./items-list.js";
import { relatedSuite } from "./related.js";
import { saveItemSuite } from "./save-item.js";
import { searchSuite } from "./search.js";

export const benchSuites: BenchSuite[] = [itemsListSuite, searchSuite, relatedSuite, saveItemSuite];
