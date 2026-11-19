import { type ProjectColor, projectColors } from "./project-color.js";

// The palette color (never neutral) used by the fewest projects; ties go by palette order.
export function pickProjectColor(used: ProjectColor[]): ProjectColor {
  const candidates = projectColors.filter((color) => color !== "neutral");
  let best: ProjectColor = candidates[0] ?? "neutral";
  let bestCount = Number.POSITIVE_INFINITY;
  for (const color of candidates) {
    const count = used.filter((c) => c === color).length;
    if (count < bestCount) {
      best = color;
      bestCount = count;
    }
  }
  return best;
}
