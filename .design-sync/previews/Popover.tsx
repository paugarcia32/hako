import { Button, FetchIndicator, Popover } from "@hako/ui";
import { useEffect, useRef } from "react";

export const Activity = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector("button")?.click();
  }, []);
  return (
    <div ref={ref} style={{ minHeight: 220 }}>
      <Popover align="start" trigger={<Button variant="ghost" icon="activity">Activity</Button>}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, width: 280 }}>
          <p className="text-xs-medium text-tertiary">In progress</p>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <span className="truncate text-primary">Postgres vs SQLite in 2026</span>
            <FetchIndicator state="pending" compact />
          </div>
          <p className="text-xs-medium text-tertiary">Failed</p>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <span className="truncate text-primary">Kernel Weekly #212</span>
            <FetchIndicator state="failed" reason="403 Forbidden" compact />
          </div>
        </div>
      </Popover>
    </div>
  );
};
