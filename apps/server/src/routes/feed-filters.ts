import type { FeedEntryListFilter, SubscribeInput } from "@hako/core/feeds";
import type { CreateFeed, FeedEntryListQuery } from "@hako/schemas";

export function toSubscribeInput(input: CreateFeed): SubscribeInput {
  return {
    url: input.url,
    destination: input.destination,
    ...(input.customTitle && { customTitle: input.customTitle }),
    ...(input.projectId && { projectId: input.projectId }),
  };
}

export function toFeedEntryListFilter(query: FeedEntryListQuery): FeedEntryListFilter {
  return {
    view: query.view,
    ...(query.feedId && { feedId: query.feedId }),
    ...(query.cursor && { cursor: query.cursor }),
    ...(query.limit && { limit: query.limit }),
  };
}
