import { IconButton, SidebarItem, SidebarSection } from "@hako/ui";

export const Projects = () => (
  <div className="bg-app" style={{ width: 240, padding: 8 }}>
    <SidebarSection label="Projects" action={<IconButton icon="plus" label="New project" size="sm" />}>
      <SidebarItem dot="project-teal" label="Homelab" count={42} />
      <SidebarItem dot="project-sky" label="Reading list" count={7} />
      <SidebarItem dot="project-rose" label="Thesis" count={18} />
    </SidebarSection>
  </div>
);

export const Collapsible = () => (
  <div className="bg-app" style={{ width: 240, padding: 8, display: "flex", flexDirection: "column", gap: 12 }}>
    <SidebarSection label="Tags" collapsible>
      <SidebarItem icon="tag" label="sqlite" count={9} />
      <SidebarItem icon="tag" label="rust" count={23} />
    </SidebarSection>
    <SidebarSection label="Feeds" collapsible defaultCollapsed>
      <SidebarItem icon="rss" label="Kernel Weekly" />
    </SidebarSection>
  </div>
);
