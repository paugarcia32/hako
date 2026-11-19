import { type ProjectColor, projectColors } from "@hako/schemas";
import type { ColorOption } from "@hako/ui";
import { colorToken } from "./smart-view-color.js";

const colorLabels: Record<ProjectColor, string> = {
  neutral: "No color",
  slate: "Slate",
  teal: "Teal",
  sky: "Sky",
  rose: "Rose",
  sand: "Sand",
  moss: "Moss",
};

export const projectColorOptions: ColorOption[] = projectColors.map((color) => {
  const token = colorToken(color);
  return token
    ? { value: color, label: colorLabels[color], token }
    : { value: color, label: colorLabels[color] };
});

export function projectToken(project: { color: ProjectColor }): string | undefined {
  return colorToken(project.color);
}
