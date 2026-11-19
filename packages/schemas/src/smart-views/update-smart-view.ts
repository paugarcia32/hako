import type { z } from "zod";
import { CreateSmartView } from "./create-smart-view.js";

export const UpdateSmartView = CreateSmartView.partial();
export type UpdateSmartView = z.infer<typeof UpdateSmartView>;
