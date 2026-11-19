import { TagExistsDetails } from "@hako/schemas";
import { HakoApiError } from "@hako/sdk";

export function existingTagOf(err: unknown): TagExistsDetails["existingTag"] | undefined {
  if (!(err instanceof HakoApiError) || err.code !== "tag_exists") return undefined;
  return TagExistsDetails.safeParse(err.details).data?.existingTag;
}
