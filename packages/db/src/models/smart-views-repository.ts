import type { SmartViewRecord } from "./smart-view-record.js";

export type SmartViewsRepository = {
  findById(id: string): SmartViewRecord | undefined;
  findByName(name: string): SmartViewRecord | undefined;
  list(): SmartViewRecord[];
  nextPosition(): number;
  insert(view: SmartViewRecord): void;
  save(view: SmartViewRecord): void;
  setPositions(ids: string[], updatedAt: Date): void;
  delete(id: string): void;
};
