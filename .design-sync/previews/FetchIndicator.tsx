import { FetchIndicator } from "@hako/ui";

const noop = () => {};

export const States = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
    <FetchIndicator state="pending" />
    <FetchIndicator state="retrying" attempt="2 of 3" />
    <FetchIndicator state="failed" reason="403 Forbidden" onRetry={noop} />
    <FetchIndicator state="ok" showOk />
  </div>
);

export const Compact = () => (
  <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
    <FetchIndicator state="pending" compact />
    <FetchIndicator state="failed" reason="Timed out after 30s" compact />
  </div>
);
