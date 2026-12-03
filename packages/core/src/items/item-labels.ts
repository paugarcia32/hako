import type { ActivityData, ItemRecord } from "@hako/db";
import { countLabel, quote } from "../operations/quote.js";
import type { OrganizeChanges } from "./models/organize-changes.js";

export function organizeLabel(
  count: number,
  { project, addTags }: OrganizeChanges,
  projectName: string | undefined,
): string {
  const items = countLabel(count, "item");
  if (project && addTags) return `Organized ${items}`;
  if (project?.kind === "set") return `Moved ${items} to ${projectName}`;
  if (project) return `Removed ${items} from their project`;
  return `Tagged ${items}`;
}

export function itemsLabel(verb: string, items: Pick<ItemRecord, "title">[]): string {
  const [only] = items;
  return items.length === 1 && only
    ? `${verb} ${quote(only.title)}`
    : `${verb} ${countLabel(items.length, "item")}`;
}

export function itemUpdateLabel(before: ItemRecord, after: ItemRecord, data: ActivityData): string {
  const fields = Object.keys(data).filter(
    (key) => key !== "titleSource" && key !== "editedFields" && key !== "urlNormalized",
  );
  const title = quote(before.title);
  if (fields.length !== 1) return `Edited ${title}`;
  switch (fields[0]) {
    case "status":
      if (after.status === "archived") return `Archived ${title}`;
      if (after.status === "read")
        return before.status === "archived" ? `Unarchived ${title}` : `Marked ${title} read`;
      return `Moved ${title} to Inbox`;
    case "projectId":
      return after.project
        ? `Moved ${title} to ${after.project.name}`
        : `Removed ${title} from ${before.project?.name ?? "its project"}`;
    case "tags":
      return `Changed tags of ${title}`;
    case "title":
      return `Renamed ${title}`;
    case "description":
      return `Edited the description of ${title}`;
    case "url":
      return `Changed the URL of ${title}`;
    default:
      return `Edited ${title}`;
  }
}
