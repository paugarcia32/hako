import { Textarea } from "@hako/ui";

export const Fields = () => (
  <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 420 }}>
    <Textarea
      label="Note"
      rows={3}
      defaultValue="Compare with the Postgres WAL-G setup before moving the homelab DB."
      hint="Only you and your agents can see notes."
    />
    <Textarea
      label="Paste the text"
      mono
      rows={3}
      placeholder="Paste the article text if the page cannot be fetched."
      error="Paste at least one paragraph."
    />
  </div>
);
