import type { Feed, FeedDestination, ProjectSummary } from "@hako/schemas";
import type { SelectOption } from "@hako/ui";

const projectPrefix = "project:";

export function destinationOptions(projects: ProjectSummary[] | undefined): SelectOption[] {
  return [
    { value: "feeds", label: "Feeds" },
    { value: "inbox", label: "Inbox" },
    ...(projects ?? []).map((p) => ({ value: `${projectPrefix}${p.id}`, label: p.name })),
  ];
}

export function destinationValue(feed: Pick<Feed, "destination" | "project">): string {
  if (feed.destination === "project" && feed.project) return `${projectPrefix}${feed.project.id}`;
  return feed.destination === "inbox" ? "inbox" : "feeds";
}

export function parseDestination(value: string): {
  destination: FeedDestination;
  projectId?: string;
} {
  if (value.startsWith(projectPrefix)) {
    return { destination: "project", projectId: value.slice(projectPrefix.length) };
  }
  return { destination: value === "inbox" ? "inbox" : "feeds" };
}

export function destinationHint(value: string): string {
  if (value === "feeds") return "Feeds is a stream to skim. Save what's worth keeping.";
  return "Every new post is saved there automatically and counts as read.";
}
