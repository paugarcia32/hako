import { cx } from "@hako/ui";
import { tagRowGridClassName } from "../../lib/tag-row-grid.js";

export function TagTableHead() {
  return (
    <div
      aria-hidden="true"
      className={cx(tagRowGridClassName, "border-b px-3 py-2 text-tertiary text-xs-medium")}
    >
      <span />
      <span>Tag</span>
      <span className="hidden @2xl:block">Description</span>
      <span className="text-right">Items</span>
      <span className="hidden @2xl:block">Last used</span>
      <span />
    </div>
  );
}
