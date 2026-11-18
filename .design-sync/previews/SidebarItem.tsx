import { SidebarItem } from "@hako/ui";

export const Navigation = () => (
  <div className="bg-app" style={{ width: 240, padding: 8, display: "flex", flexDirection: "column", gap: 2 }}>
    <SidebarItem icon="inbox" label="Inbox" count={10} active />
    <SidebarItem icon="layers" label="All items" count="1,284" />
    <SidebarItem icon="archive" label="Archive" count="1,017" />
    <SidebarItem dot="project-teal" label="Homelab" count={42} />
    <SidebarItem dot="project-rose" label="Thesis" count={18} />
  </div>
);

export const FeedsAndStates = () => (
  <div className="bg-app" style={{ width: 240, padding: 8, display: "flex", flexDirection: "column", gap: 2 }}>
    <SidebarItem icon="rss" label="Simon Willison" count={12} unread />
    <SidebarItem icon="rss" label="Kernel Weekly" trailing={<span className="text-xs text-danger">Failing</span>} />
    <SidebarItem icon="loader" spin label="Fetching 1 item…" />
  </div>
);

export const Dark = () => (
  <div data-theme="dark" className="bg-app" style={{ width: 240, padding: 8, display: "flex", flexDirection: "column", gap: 2 }}>
    <SidebarItem icon="inbox" label="Inbox" count={10} active />
    <SidebarItem icon="layers" label="All items" count="1,284" />
    <SidebarItem dot="project-sky" label="Reading list" count={7} />
  </div>
);
