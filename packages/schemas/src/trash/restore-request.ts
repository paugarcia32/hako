import type { z } from "zod";
import { TrashSelection } from "./trash-selection.js";

export const RestoreRequest = TrashSelection;
export type RestoreRequest = z.infer<typeof RestoreRequest>;
