import { SearchInput } from "@hako/ui";

export const Default = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 360 }}>
    <SearchInput aria-label="Search" placeholder="Search" kbd="/" />
    <SearchInput aria-label="Search" defaultValue="how do I back up sqlite" />
    <SearchInput size="sm" aria-label="Search feeds" placeholder="Search feeds" />
  </div>
);
