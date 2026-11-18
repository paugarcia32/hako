import { Select } from "@hako/ui";

const noop = () => {};
const projects = [
  { value: "homelab", label: "Homelab" },
  { value: "reading", label: "Reading list" },
  { value: "thesis", label: "Thesis" },
];

export const Fields = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 320 }}>
    <Select label="New posts go to" value="reading" onValueChange={noop} options={projects} hint="You can change it per feed later." />
    <Select label="Project" value="" placeholder="No project" onValueChange={noop} options={projects} />
    <Select label="Duplicates" value="skip" onValueChange={noop} options={[{ value: "skip", label: "Skip" }]} error="Choose what happens to duplicates." />
  </div>
);

export const SmallAndDisabled = () => (
  <div style={{ display: "flex", gap: 8 }}>
    <Select size="sm" aria-label="Sort" value="newest" onValueChange={noop} options={[{ value: "newest", label: "Newest first" }]} />
    <Select size="sm" aria-label="Status" value="archived" disabled onValueChange={noop} options={[{ value: "archived", label: "Archived" }]} />
  </div>
);
