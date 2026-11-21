import type { PanelPosition } from "../models/panel-position.js";

export function panelPosition(ids: string[], id: string): PanelPosition {
  const index = ids.indexOf(id);
  const previousId = index > 0 ? ids[index - 1] : undefined;
  const nextId = index >= 0 ? ids[index + 1] : undefined;
  return {
    index,
    total: ids.length,
    ...(previousId !== undefined && { previousId }),
    ...(nextId !== undefined && { nextId }),
  };
}
