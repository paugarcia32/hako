import type { ProjectSummary } from "@hako/schemas";
import type { DragEvent } from "react";

export type ProjectRowProps = {
  project: ProjectSummary;
  index: number;
  last: boolean;
  dropTarget: boolean;
  onMove(to: number): void;
  onDragTarget(over: boolean): void;
  onDropOn(event: DragEvent): void;
};
