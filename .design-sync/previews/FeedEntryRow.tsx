import { FeedEntryRow } from "@hako/ui";
import { useState } from "react";

const noop = () => {};

export const Entries = () => {
  const [active, setActive] = useState(0);
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, maxWidth: 760, display: "flex", flexDirection: "column", gap: 1 }}>
      <FeedEntryRow
        feedName="Fieldnotes"
        feedIcon="rss"
        title="Backups you have actually restored"
        summary="A ten-minute restore drill tells you more than a month of green checkmarks."
        time="09:12"
        unread
        active={active === 0}
        onFocusRow={() => setActive(0)}
        onOpen={noop}
        onSave={noop}
        onToProject={noop}
        onDismiss={noop}
      />
      <FeedEntryRow
        feedName="Jeff Geerling"
        feedIcon="video"
        title="I replaced my NAS with three Raspberry Pis"
        summary="YouTube · 18:40 · Power draw, ZFS on USB, and why I went back."
        time="08:30"
        unread
        active={active === 1}
        onFocusRow={() => setActive(1)}
        onOpen={noop}
        onSave={noop}
        onToProject={noop}
        onDismiss={noop}
      />
      <FeedEntryRow
        feedName="Fieldnotes"
        feedIcon="rss"
        title="SQLite pragmas worth setting on day one"
        summary="journal_mode, synchronous, foreign_keys, and busy_timeout."
        time="06:48"
        unread={false}
        saved="Saved to Inbox"
        active={active === 2}
        onFocusRow={() => setActive(2)}
        onOpen={noop}
        onDismiss={noop}
      />
    </ul>
  );
};
