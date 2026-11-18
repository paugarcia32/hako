import { Icon } from "@hako/ui";

const names = [
  "inbox", "layers", "archive", "search", "folder", "tag", "rss", "settings", "link", "article",
  "video", "pdf", "tweet", "plus", "check", "checkCircle", "x", "more", "refresh", "alert",
  "loader", "agent", "sparkle", "user", "list", "board", "external", "trash", "sort", "filter",
  "chevronDown", "chevronRight", "copy", "key", "upload", "book", "clock", "sun", "moon",
  "monitor", "activity", "note", "play",
] as const;

export const Glyphs = () => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 88px)", gap: 12, color: "var(--text-secondary)" }}>
    {names.map((n) => (
      <div key={n} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <Icon name={n} />
        <span className="text-xs text-tertiary">{n}</span>
      </div>
    ))}
  </div>
);

export const Sizes = () => (
  <div style={{ display: "flex", gap: 16, alignItems: "center", color: "var(--text-secondary)" }}>
    <Icon name="inbox" size="nav" />
    <Icon name="inbox" size="button" />
    <Icon name="inbox" size="card" />
    <Icon name="loader" spin className="text-warning" />
    <Icon name="agent" className="text-agent" />
  </div>
);
