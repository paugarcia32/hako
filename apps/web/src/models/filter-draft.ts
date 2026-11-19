import type { FilterDraftKind } from "./filter-draft-kind.js";

export type FilterDraft = { kind: FilterDraftKind; values: string[]; negated: boolean };
