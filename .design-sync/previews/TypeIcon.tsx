import { TypeIcon } from "@hako/ui";

const types = ["article", "link", "video", "pdf", "tweet", "feed"] as const;

export const WithLabels = () => (
  <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
    {types.map((t) => (
      <TypeIcon key={t} type={t} showLabel />
    ))}
  </div>
);

export const IconsOnly = () => (
  <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
    {types.map((t) => (
      <TypeIcon key={t} type={t} size="card" />
    ))}
  </div>
);
