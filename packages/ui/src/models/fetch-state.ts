// `skipped`: kept as a link only, so there is nothing to show.
// `limited`: the site only gave a generic page; quiet, never an error color.
// `queued`: waiting for a worker.
export type FetchState =
  | "queued"
  | "pending"
  | "retrying"
  | "failed"
  | "ok"
  | "skipped"
  | "limited";
