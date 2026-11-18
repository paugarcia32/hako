import { Button, IconButton, ProjectBadge, SidePanel, StatusPill, TagChip, TypeIcon } from "@hako/ui";

const noop = () => {};

export const ItemDetail = () => (
  <div className="bg-app" style={{ height: 560, display: "flex", justifyContent: "flex-end" }}>
    <SidePanel
      label="Item detail"
      onClose={noop}
      crumb={
        <>
          <span>Inbox</span>
          <span>·</span>
          <span className="truncate">litestream.io</span>
        </>
      }
      actions={<IconButton icon="external" label="Open original" />}
      footer={
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <Button variant="ghost" icon="trash">Delete</Button>
          <Button icon="archive" kbd="E">Archive</Button>
        </div>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <TypeIcon type="article" showLabel />
        <h1 className="text-xl text-primary">Self-hosting SQLite with continuous backups</h1>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <ProjectBadge name="Homelab" color="project-teal" />
          <StatusPill status="inbox" />
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <TagChip label="sqlite" onRemove={noop} />
          <TagChip label="backups" onRemove={noop} />
          <TagChip label="litestream" variant="suggested" onAccept={noop} onReject={noop} />
        </div>
        <p className="text-sm text-secondary">
          Litestream streams every change in your SQLite database to S3-compatible storage, so a
          single-file database can survive the loss of its server.
        </p>
      </div>
    </SidePanel>
  </div>
);
