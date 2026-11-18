import { Button, Menu } from "@hako/ui";
import { useEffect, useRef } from "react";

const noop = () => {};

function OpenOnMount({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const trigger = ref.current?.querySelector("button");
    trigger?.focus();
    trigger?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  }, []);
  return <div ref={ref} style={{ minHeight: 300 }}>{children}</div>;
}

export const ItemActions = () => (
  <OpenOnMount>
    <Menu
      trigger={<Button variant="ghost" icon="more">More</Button>}
      items={[
        { label: "Open original", icon: "external", kbd: "O", onSelect: noop },
        { label: "Copy link", icon: "copy", onSelect: noop },
        { label: "Move to project…", icon: "folder", kbd: "M", onSelect: noop },
        { type: "separator" },
        { label: "Archive", icon: "archive", kbd: "E", onSelect: noop },
        { label: "Delete", icon: "trash", danger: true, onSelect: noop },
      ]}
    />
  </OpenOnMount>
);

export const ProjectPicker = () => (
  <OpenOnMount>
    <Menu
      trigger={<Button iconRight="chevronDown">Project</Button>}
      items={[
        { type: "label", label: "Move to project" },
        { label: "Homelab", dot: "project-teal", checked: true, onSelect: noop },
        { label: "Reading list", dot: "project-sky", onSelect: noop },
        { label: "Thesis", dot: "project-rose", onSelect: noop },
        { label: "Archive 2025", dot: "project-sand", disabled: true, onSelect: noop },
      ]}
    />
  </OpenOnMount>
);
