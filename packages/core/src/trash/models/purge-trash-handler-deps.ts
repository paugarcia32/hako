import type { TrashService } from "./trash-service.js";

export type PurgeTrashHandlerDeps = {
  userId: string;
  trash: TrashService;
  now(): Date;
};
