import { OriginMarker } from "@hako/ui";

export const Origins = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
    <OriginMarker origin="agent" agent="research-bot" />
    <OriginMarker origin="user" showUser />
    <OriginMarker origin="agent" agent="feed-digest" compact />
  </div>
);
