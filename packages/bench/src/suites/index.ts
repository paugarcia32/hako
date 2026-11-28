import type { BenchSuite } from "../models/bench-suite.js";
import { itemsListSuite } from "./items-list.js";
import { saveItemSuite } from "./save-item.js";
import { searchSuite } from "./search.js";

export const benchSuites: BenchSuite[] = [itemsListSuite, searchSuite, saveItemSuite];
