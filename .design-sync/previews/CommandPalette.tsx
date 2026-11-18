import { CommandPalette } from "@hako/ui";

const noop = () => {};

export const Open = () => (
  <CommandPalette
    open
    onOpenChange={noop}
    groups={[
      {
        label: "Actions",
        items: [
          { id: "add", label: "Add item", icon: "plus", kbd: "N", onSelect: noop },
          { id: "import", label: "Import bookmarks…", icon: "upload", onSelect: noop },
          { id: "feed", label: "Add feed…", icon: "rss", onSelect: noop },
        ],
      },
      {
        label: "Go to",
        items: [
          { id: "inbox", label: "Inbox", icon: "inbox", hint: "10 items", onSelect: noop },
          { id: "archive", label: "Archive", icon: "archive", onSelect: noop },
          { id: "settings", label: "Settings", icon: "settings", onSelect: noop },
        ],
      },
    ]}
  />
);
