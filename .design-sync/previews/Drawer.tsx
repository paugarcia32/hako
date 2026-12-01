import { Drawer, SidebarItem } from "@hako/ui";

const noop = () => {};

export const NavigationMenu = () => (
  <div className="bg-surface" style={{ minHeight: 520 }}>
    <Drawer open onOpenChange={noop} title="Menu">
      <div style={{ display: "flex", flexDirection: "column", gap: 2, padding: 12 }}>
        <SidebarItem icon="inbox" label="Inbox" count="12" active />
        <SidebarItem icon="layers" label="All" count="1,284" />
        <SidebarItem icon="archive" label="Archive" count="1,017" />
      </div>
    </Drawer>
  </div>
);
