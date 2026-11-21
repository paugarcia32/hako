import { cx } from "../lib/cx.js";
import type { IconName } from "../models/icon-name.js";
import type { IconSize } from "../models/icon-size.js";
import type { ItemTypeName } from "../models/item-type-name.js";
import { Icon } from "./icon.js";

type Props = { type: ItemTypeName; size?: IconSize; showLabel?: boolean; className?: string };

const typeLook: Record<ItemTypeName, { icon: IconName; label: string }> = {
  link: { icon: "link", label: "Link" },
  article: { icon: "article", label: "Article" },
  video: { icon: "video", label: "Video" },
  pdf: { icon: "pdf", label: "PDF" },
  tweet: { icon: "tweet", label: "Post" },
  file: { icon: "file", label: "File" },
};

export function TypeIcon({ type, size = "nav", showLabel, className }: Props) {
  const { icon, label } = typeLook[type];
  return (
    <span className={cx("inline-flex items-center gap-1.5 text-tertiary", className)}>
      <Icon name={icon} size={size} label={showLabel ? undefined : label} />
      {showLabel && <span className="text-xs-medium uppercase tracking-wide">{label}</span>}
    </span>
  );
}
