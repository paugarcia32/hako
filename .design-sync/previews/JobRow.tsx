import { Button, JobRow } from "@hako/ui";

export const Jobs = () => (
  <ul className="max-w-panel-width" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column" }}>
    <JobRow state="queued" title="https://arxiv.org/pdf/2405.11963" mono status="Queued · starts after the current 2" time="now" />
    <JobRow state="running" title="https://brandur.org/postgres-queues" mono status="Extracting text" progress={0.6} time="4s" />
    <JobRow state="retrying" title="https://jvns.ca/blog/dns-debugging" mono status="Retrying (2 of 3) · timed out after 30 s" time="1m" />
    <JobRow
      state="failed"
      title="https://medium.com/@platform-notes/zero-downtime"
      mono
      status="403 Forbidden · the site blocked the fetch"
      actions={
        <Button size="sm" icon="refresh">
          Retry
        </Button>
      }
    />
    <JobRow state="done" title="Local-first software: you own your data" time="24m" />
    <JobRow state="cancelled" title="https://example.com/skipped" mono status="Cancelled" time="2h" />
  </ul>
);
