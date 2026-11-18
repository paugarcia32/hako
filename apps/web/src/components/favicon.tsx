import type { ItemType } from "@hako/schemas";
import { TypeIcon } from "@hako/ui";
import { useState } from "react";

type Props = { url: string | undefined; type: ItemType };

export function Favicon({ url, type }: Props) {
  const [broken, setBroken] = useState(false);
  if (!url || broken) return <TypeIcon type={type} />;
  return (
    <img
      src={url}
      alt=""
      className="size-4 shrink-0 animate-fade-in rounded-sm"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
    />
  );
}
