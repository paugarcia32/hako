import { Button, FetchErrorCard } from "@hako/ui";

export const Failed = () => (
  <FetchErrorCard
    className="max-w-panel-width"
    title="Couldn't fetch this page"
    explanation="medium.com answered 403 Forbidden. The site blocks automated readers, so Hako has the link but not the text."
    facts={[
      { label: "Response", value: "403 Forbidden", danger: true },
      { label: "Attempts", value: "3 of 3 · gave up" },
      { label: "Last try", value: "Yesterday 18:24" },
    ]}
    actions={
      <>
        <Button variant="primary" icon="refresh">
          Retry
        </Button>
        <Button variant="ghost">Keep as link only</Button>
      </>
    }
  />
);

export const Limited = () => (
  <FetchErrorCard
    className="max-w-panel-width"
    state="limited"
    title="Only the link was saved"
    explanation="reddit.com asked for a browser check, so Hako has the link but not the content."
    facts={[
      { label: "Tried", value: "Reddit's embed, the page, oEmbed, the page's metadata" },
      { label: "Last try", value: "Today 15:40" },
    ]}
    actions={<Button icon="refresh">Try again</Button>}
  />
);

export const Pending = () => (
  <FetchErrorCard className="max-w-panel-width" state="pending" title="Fetching this page…" explanation="Extracting text" />
);
