import { Input } from "@hako/ui";

export const Fields = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 360 }}>
    <Input label="Name" defaultValue="research-bot" hint="Shown next to everything this key adds." />
    <Input label="Feed URL" mono icon="link" placeholder="https://example.com/feed.xml" />
    <Input label="Website" mono defaultValue="kernelweekly.dev" error="No feed found at this address." />
  </div>
);

export const Small = () => (
  <div style={{ display: "flex", gap: 8, maxWidth: 360 }}>
    <Input size="sm" aria-label="Filter tags" icon="tag" placeholder="Filter tags" />
  </div>
);
