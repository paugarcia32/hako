import { IconButton, TagOriginIcon, TagTableHeader, TagTableRow } from "@hako/ui";
import { useState } from "react";

export const Rows = () => {
  const [selected, setSelected] = useState<Record<string, boolean>>({ docker2: true, containers: true });
  const toggle = (name: string) => (on: boolean) => setSelected((s) => ({ ...s, [name]: on }));
  return (
    <div style={{ display: "flex", flexDirection: "column", maxWidth: 880 }}>
      <TagTableHeader />
      <ul style={{ listStyle: "none", margin: 0, padding: "4px 0 0", display: "flex", flexDirection: "column", gap: 1 }}>
        <TagTableRow
          name="docker"
          nameCell="docker"
          descriptionCell="Containers, images and Compose files."
          countCell="41"
          lastUsedLabel="Yesterday"
          selected={!!selected.docker}
          onSelectedChange={toggle("docker")}
          actions={<IconButton icon="more" label="docker actions" size="sm" />}
        />
        <TagTableRow
          name="docker2"
          nameCell={
            <>
              docker2 <TagOriginIcon agent="research-bot" />
            </>
          }
          descriptionCell="—"
          countCell="6"
          lastUsedLabel="Oct 2"
          selected={!!selected.docker2}
          suggested
          active
          onSelectedChange={toggle("docker2")}
        />
        <TagTableRow
          name="containers"
          nameCell={
            <>
              containers <TagOriginIcon agent="research-bot" />
            </>
          }
          descriptionCell="—"
          countCell="3"
          lastUsedLabel="Sep 21"
          selected={!!selected.containers}
          suggested
          onSelectedChange={toggle("containers")}
        />
      </ul>
    </div>
  );
};
