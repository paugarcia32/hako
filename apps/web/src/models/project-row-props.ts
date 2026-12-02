import type { ProjectSummary } from "@hako/schemas";
import type { KeyboardEvent, PointerEvent } from "react";

export type ProjectRowProps = {
  project: ProjectSummary;
  index: number;
  last: boolean;
  // Picked up by pointer or keyboard: the row floats above the others.
  lifted: boolean;
  // Pixels the row is moved while a drag is on: the dragged row follows the pointer, neighbours make room.
  offset: number;
  dragging: boolean;
  onMove(to: number): void;
  onHandlePointerDown(event: PointerEvent<HTMLButtonElement>): void;
  onHandlePointerMove(event: PointerEvent<HTMLButtonElement>): void;
  onHandlePointerUp(): void;
  onHandleKeyDown(event: KeyboardEvent<HTMLButtonElement>): void;
};
