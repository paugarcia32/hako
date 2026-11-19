import type { TrashService } from "./trash-service.js";

export type PurgeTrashHandlerDeps = {
  trash: TrashService;
  now(): Date;
};
