import type { Repositories } from "@hako/db";
import { agentSessionGapLimits } from "@hako/schemas";

export const agentSessionGapKey = "agentHistory.sessionGapMinutes";
export const defaultAgentSessionGapMinutes = 30;

export function readAgentSessionGapMinutes(repos: Pick<Repositories, "settings">): number {
  const stored = repos.settings.get(agentSessionGapKey);
  return typeof stored === "number" &&
    Number.isInteger(stored) &&
    stored >= agentSessionGapLimits.min &&
    stored <= agentSessionGapLimits.max
    ? stored
    : defaultAgentSessionGapMinutes;
}

export function agentSessionGapMs(repos: Pick<Repositories, "settings">): number {
  return readAgentSessionGapMinutes(repos) * 60 * 1000;
}
