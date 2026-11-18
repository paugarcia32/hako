import { IconButton, Tooltip } from "@hako/ui";
import { useEffect, useRef } from "react";

export const WithShortcut = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector("button")?.focus();
  }, []);
  return (
    <div ref={ref} style={{ padding: "48px 80px 16px" }}>
      <Tooltip label="Archive" kbd="E">
        <IconButton icon="archive" label="Archive" />
      </Tooltip>
    </div>
  );
};
