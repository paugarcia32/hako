import { StatusPill } from "@hako/ui";

export const Statuses = () => (
  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
    <StatusPill status="inbox" />
    <StatusPill status="read" />
    <StatusPill status="archived" />
  </div>
);
