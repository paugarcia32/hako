import { Switch } from "@hako/ui";

const noop = () => {};

export const States = () => (
  <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
    <Switch checked onCheckedChange={noop} aria-label="Fetch full text" />
    <Switch checked={false} onCheckedChange={noop} aria-label="Suggest tags" />
    <Switch checked onCheckedChange={noop} aria-label="Locked on" disabled />
    <Switch checked={false} onCheckedChange={noop} aria-label="Locked off" disabled />
  </div>
);
