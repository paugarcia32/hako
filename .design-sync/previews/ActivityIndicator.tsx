import { ActivityIndicator } from "@hako/ui";

export const States = () => (
  <div className="bg-app" style={{ width: 240, padding: 12, display: "flex", flexDirection: "column", gap: 2 }}>
    <ActivityIndicator activeLabel="Fetching 3 items…" failed={2} />
    <ActivityIndicator failed={2} />
    <ActivityIndicator failed={0} />
  </div>
);

export const Fetching = () => (
  <div className="bg-app" style={{ width: 240, padding: 12 }}>
    <ActivityIndicator activeLabel="Fetching 4 items…" failed={0} />
  </div>
);
