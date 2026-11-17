import { useState } from "react";

type Props = { url: string | undefined };

export function Favicon({ url }: Props) {
  const [broken, setBroken] = useState(false);
  if (!url || broken) {
    return (
      <span className="inline-block size-4 shrink-0 rounded-sm bg-stone-200 dark:bg-stone-700" />
    );
  }
  return (
    <img
      src={url}
      alt=""
      className="size-4 shrink-0 rounded-sm"
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
    />
  );
}
