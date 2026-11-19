import type { z } from "zod";
import { TrashSelection } from "./trash-selection.js";

export const PurgeRequest = TrashSelection;
export type PurgeRequest = z.infer<typeof PurgeRequest>;
