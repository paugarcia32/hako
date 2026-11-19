import type { z } from "zod";
import { ProjectColor, projectColors } from "../projects/project-color.js";

export const smartViewColors = projectColors;
export const SmartViewColor = ProjectColor;
export type SmartViewColor = z.infer<typeof SmartViewColor>;
