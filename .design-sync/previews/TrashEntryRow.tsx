import { OriginMarker, TrashEntryRow } from "@hako/ui";
import { useState } from "react";

const noop = () => {};

export const Entries = () => {
  const [selected, setSelected] = useState(false);
  const [expanded, setExpanded] = useState(true);
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, maxWidth: 760, display: "flex", flexDirection: "column", gap: 1 }}>
      <TrashEntryRow
        icon="article"
        name="Designing software that stays out of the way"
        label="Designing software that stays out of the way"
        deletedLabel="Deleted 2 h ago"
        purgeLabel="deleted forever in 30 days"
        selected={selected}
        onSelectedChange={setSelected}
        onRestore={noop}
      />
      <TrashEntryRow
        icon="folder"
        name="Project reading-group · 9 items"
        label="Project reading-group · 9 items"
        deletedLabel="Deleted yesterday"
        purgeLabel="deleted forever in 29 days"
        selected={false}
        onSelectedChange={noop}
        onRestore={noop}
        restoring
      />
      <TrashEntryRow
        icon="layers"
        name="8 items"
        label="8 items"
        origin={<OriginMarker origin="agent" label="Deleted by an agent" compact />}
        deletedLabel="Deleted Nov 12"
        purgeLabel="deleted forever in 23 days"
        selected={false}
        onSelectedChange={noop}
        onRestore={noop}
        expanded={expanded}
        onExpandedChange={setExpanded}
      >
        <p className="text-xs text-tertiary" style={{ margin: 0, padding: "8px 0" }}>
          Notes on running SQLite in production · The Grug Brained Developer · and 6 more
        </p>
      </TrashEntryRow>
    </ul>
  );
};
