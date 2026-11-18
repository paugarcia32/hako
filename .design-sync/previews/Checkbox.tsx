import { Checkbox } from "@hako/ui";

const noop = () => {};

export const States = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    <Checkbox checked onCheckedChange={noop} label="Skip duplicates" />
    <Checkbox checked={false} onCheckedChange={noop} label="Fetch full text in the background" />
    <Checkbox checked onCheckedChange={noop} label="Keep folder names as tags" disabled />
    <Checkbox checked={false} onCheckedChange={noop} label="Mark everything as read" disabled />
  </div>
);

export const HiddenLabel = () => (
  <div style={{ display: "flex", gap: 12 }}>
    <Checkbox checked onCheckedChange={noop} label="Select Self-hosting SQLite backups" hideLabel />
    <Checkbox checked={false} onCheckedChange={noop} label="Select Postgres vs SQLite in 2026" hideLabel />
  </div>
);
