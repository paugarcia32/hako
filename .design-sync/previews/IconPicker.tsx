import { IconPicker, type ProjectIconName } from "@hako/ui";
import { useState } from "react";

const icons: ProjectIconName[] = ["dot", "folder", "code", "rocket", "book", "star", "leaf", "coffee"];

export const ProjectIconChoice = () => {
  const [value, setValue] = useState<ProjectIconName>("code");
  return <IconPicker label="Icon" icons={icons} value={value} onValueChange={setValue} color="project-teal" />;
};

export const DefaultDot = () => {
  const [value, setValue] = useState<ProjectIconName>("dot");
  return <IconPicker label="Icon" icons={icons} value={value} onValueChange={setValue} />;
};
