import type { ActivityData, FeedEntryState, JsonValue } from "@hako/db";
import type { EntryStatesData } from "./models/entry-states-data.js";

export function toStatesData(states: FeedEntryState[]): ActivityData {
  return {
    ids: states.map((s) => s.id),
    from: states.map((s) => {
      const data: Record<string, JsonValue> = { id: s.id, outcome: s.outcome };
      if (s.readAt) data.readAt = s.readAt.toISOString();
      if (s.outcomeAt) data.outcomeAt = s.outcomeAt.toISOString();
      if (s.itemId) data.itemId = s.itemId;
      return data;
    }),
  };
}

export function fromStatesData(data: EntryStatesData): FeedEntryState[] {
  return data.from.map((s) => {
    const state: FeedEntryState = { id: s.id, outcome: s.outcome };
    if (s.readAt) state.readAt = new Date(s.readAt);
    if (s.outcomeAt) state.outcomeAt = new Date(s.outcomeAt);
    if (s.itemId) state.itemId = s.itemId;
    return state;
  });
}
