import type { FeedKind } from "@hako/schemas";
import { Icon } from "@hako/ui";
import { useState } from "react";
import { feedIcon } from "../../lib/feed-labels.js";

type Props = { url: string | undefined; kind: FeedKind };

export function FeedIcon({ url, kind }: Props) {
  const [broken, setBroken] = useState(false);
  if (!url || broken) return <Icon name={feedIcon(kind)} size="nav" className="shrink-0" />;
  return (
    <img
      src={url}
      alt=""
      className="size-icon-nav shrink-0 rounded-sm"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
    />
  );
}
