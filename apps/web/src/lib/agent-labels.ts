import type { AgentSummary, OperationChange, OperationDetail, TargetRef } from "@hako/schemas";
import type { SimpleChange } from "../models/simple-change.js";
import { timeAgo } from "./feed-labels.js";
import { formatDateTime } from "./format.js";

const timeOfDay = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });

export function actionsLabel(count: number): string {
  return `${count} action${count === 1 ? "" : "s"}`;
}

export function agentActivityLabel(agent: AgentSummary, now: Date = new Date()): string {
  const parts: string[] = [];
  if (agent.lastActivityAt) parts.push(`Active ${timeAgo(agent.lastActivityAt, now)}`);
  if (agent.recentActions > 0) parts.push(`${actionsLabel(agent.recentActions)} today`);
  return parts.length > 0 ? parts.join(" · ") : "No activity";
}

export function sessionRange(startedAt: string, endedAt: string, now: Date = new Date()): string {
  const start = new Date(startedAt);
  const end = new Date(endedAt);
  const from = formatDateTime(startedAt, now);
  if (start.toDateString() === end.toDateString()) {
    const until = timeOfDay.format(end);
    return until === timeOfDay.format(start) ? from : `${from} – ${until}`;
  }
  return `${from} – ${formatDateTime(endedAt, now)}`;
}

export function clockTime(iso: string): string {
  return timeOfDay.format(new Date(iso));
}

export function targetsSummary(targets: TargetRef[], targetCount: number) {
  const [first] = targets;
  return { target: first?.name, extra: Math.max(0, targetCount - 1) };
}

const fieldLabels: Record<string, string> = {
  title: "Title",
  description: "Description",
  url: "URL",
  status: "Status",
  name: "Name",
  color: "Color",
  icon: "Icon",
  query: "Query",
  layout: "Layout",
  sort: "Sort",
  groupBy: "Grouping",
  customTitle: "Title",
  destination: "Destination",
};

export function fieldLabel(field: string): string {
  return fieldLabels[field] ?? field;
}

const entryActions: Record<Extract<OperationChange, { kind: "entries" }>["action"], string> = {
  read: "Marked read",
  dismissed: "Dismissed",
  undismissed: "Brought back",
  saved: "Saved",
};

const listNames: Record<Extract<OperationChange, { kind: "reordered" }>["targetType"], string> = {
  project: "projects",
  smart_view: "smart views",
};

export function simpleChangeText(change: SimpleChange): string {
  switch (change.kind) {
    case "created":
      return "Created";
    case "deleted":
      return "Moved to the trash or deleted";
    case "restored":
      return "Restored from the trash";
    case "summary":
      return change.text;
    case "merged":
      return `Merged ${change.sources.join(", ")} into this tag (${change.itemCount} items gained it)`;
    case "reordered":
      return `Reordered ${change.count} ${listNames[change.targetType]}`;
    case "entries":
      return `${entryActions[change.action]} ${change.count} feed entr${change.count === 1 ? "y" : "ies"}`;
  }
}

export const undoBlockedText: Record<NonNullable<OperationDetail["undoBlockedReason"]>, string> = {
  already_undone: "Already undone",
  not_undoable: "This kind of change can't be undone",
};
