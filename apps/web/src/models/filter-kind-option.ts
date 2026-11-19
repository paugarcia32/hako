import type { FilterDraftKind } from "./filter-draft-kind.js";

export type FilterKindOption = {
  kind: FilterDraftKind;
  label: string;
  input: "names" | "choices" | "flag";
  choices?: readonly string[];
};
