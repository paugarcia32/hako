import { ProjectBadge } from "@hako/ui";

export const Projects = () => (
  <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
    <ProjectBadge name="Homelab" color="project-teal" />
    <ProjectBadge name="Reading list" color="project-sky" />
    <ProjectBadge name="Thesis" color="project-rose" />
    <ProjectBadge name="Garden" color="project-moss" />
    <ProjectBadge name="Trips" color="project-sand" />
    <ProjectBadge name="Work" color="project-slate" />
    <ProjectBadge name="No color" />
  </div>
);
