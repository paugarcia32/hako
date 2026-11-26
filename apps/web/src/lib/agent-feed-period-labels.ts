import { type AgentFeedPeriod, agentFeedPeriods } from "@hako/schemas";
import type { SelectOption } from "@hako/ui";

export const agentFeedPeriodLabels: Record<AgentFeedPeriod, string> = {
  "1d": "Last 24 hours",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  all: "All time",
};

export const agentFeedPeriodOptions: SelectOption[] = agentFeedPeriods.map((value) => ({
  value,
  label: agentFeedPeriodLabels[value],
}));
