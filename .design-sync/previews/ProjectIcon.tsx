import { ProjectIcon } from "@hako/ui";

export const DotsAndGlyphs = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
    <ProjectIcon icon="dot" color="project-teal" label="hako" />
    <ProjectIcon icon="dot" color="project-slate" label="infra" />
    <ProjectIcon icon="code" color="project-sky" label="side projects" />
    <ProjectIcon icon="book" color="project-rose" label="reading group" />
    <ProjectIcon icon="leaf" color="project-moss" label="home lab" />
    <ProjectIcon icon="dot" label="no color" />
  </div>
);

export const Sizes = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
    <ProjectIcon icon="rocket" color="project-sand" size="nav" label="nav size" />
    <ProjectIcon icon="rocket" color="project-sand" size="button" label="button size" />
    <ProjectIcon icon="rocket" color="project-sand" size="card" label="card size" />
    <ProjectIcon icon="dot" color="project-sand" size="card" label="card dot" />
  </div>
);
