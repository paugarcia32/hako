import type { ProjectColor } from "@hako/schemas";
import type { ProjectColorToken } from "../models/project-color-token.js";

export function projectColorToken(color: ProjectColor): ProjectColorToken {
  return color === "neutral" ? "text-tertiary" : `project-${color}`;
}
