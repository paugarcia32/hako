import type { ProjectWithCount } from "@hako/db";
import { oneLine } from "./saved-content.js";

export function describeProject({ name, id, itemCount, description }: ProjectWithCount): string {
  const about = description ? `: ${oneLine(description)}` : "";
  return `${oneLine(name)} (id ${id}, ${itemCount} items)${about}`;
}
