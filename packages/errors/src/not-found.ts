import { NotFoundError } from "./app-error.js";
import type { AppErrorOptions } from "./models/app-error-options.js";
import type { NotFoundResource } from "./models/not-found-resource.js";

const labels: Record<NotFoundResource, string> = {
  api_key: "API key",
  export: "Export",
  feed: "Feed",
  feed_entry: "Feed entry",
  file: "File",
  image: "Image",
  item: "Item",
  import: "Import",
  invite: "Invite",
  job: "Job",
  note: "Note",
  operation: "Operation",
  project: "Project",
  session: "Session",
  smart_view: "Smart view",
  tag: "Tag",
  user: "User",
};

export function notFound(
  resource: NotFoundResource,
  id: string,
  options?: AppErrorOptions & { message?: string },
): NotFoundError {
  const { message = `${labels[resource]} not found`, ...errorOptions } = options ?? {};
  return new NotFoundError(`${resource}_not_found`, message, { id }, errorOptions);
}
