import type { AgentFeedOperation } from "@hako/schemas";
import { formatDate } from "@hako/ui/format";
import type { AgentFeedDay } from "../models/agent-feed-day.js";
import type { AgentFeedSession } from "../models/agent-feed-session.js";

function dayLabel(iso: string, now: Date): string {
  const date = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return formatDate(iso);
}

function groupFeedSessions(operations: AgentFeedOperation[]): AgentFeedSession[] {
  const sessions = new Map<string, AgentFeedSession>();
  for (const operation of operations) {
    const found = sessions.get(operation.session.id);
    if (found) found.operations.push(operation);
    else {
      sessions.set(operation.session.id, {
        session: operation.session,
        agent: operation.agent,
        operations: [operation],
      });
    }
  }
  return [...sessions.values()];
}

// The feed comes newest first: a session sits under the day of its newest action.
export function groupAgentFeed(
  operations: AgentFeedOperation[],
  now: Date = new Date(),
): AgentFeedDay[] {
  const days: AgentFeedDay[] = [];
  for (const entry of groupFeedSessions(operations)) {
    const [newest] = entry.operations;
    if (!newest) continue;
    const label = dayLabel(newest.createdAt, now);
    const last = days.at(-1);
    if (last?.label === label) last.sessions.push(entry);
    else days.push({ label, sessions: [entry] });
  }
  return days;
}
