export type FetchState =
  | "queued"
  | "pending"
  | "retrying"
  | "failed"
  | "ok"
  | "skipped"
  | "limited";
