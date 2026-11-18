import { accessLevels, type MeResponse } from "@hako/schemas";

export function canOrganize(me: MeResponse): boolean {
  if (me.kind === "user") return true;
  return accessLevels.indexOf(me.level) >= accessLevels.indexOf("reorganize");
}
