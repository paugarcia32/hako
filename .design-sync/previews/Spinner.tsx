import { Spinner } from "@hako/ui";

export const Sizes = () => (
  <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
    <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }} className="text-sm text-secondary">
      <Spinner size="nav" label="Fetching" /> Fetching 3 items…
    </span>
    <Spinner size="button" label="Loading" />
    <Spinner size="card" label="Loading" className="text-warning" />
  </div>
);
