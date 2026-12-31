import { formatCount } from "@hako/ui/format";

export function searchSummary(
  items: number,
  passages: number,
  hasMore: boolean,
  byText: boolean,
): string {
  const itemText = `${formatCount(items)}${hasMore ? "+" : ""} ${items === 1 && !hasMore ? "item" : "items"}`;
  const passageText = `${formatCount(passages)} ${passages === 1 ? "passage" : "passages"}`;
  return [itemText, passageText, byText ? "matched by text" : "matched by filters"].join(" · ");
}
