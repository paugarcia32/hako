export type ShareState =
  | { kind: "saving"; url: string }
  | { kind: "noLink" }
  | { kind: "failed"; url: string; message: string };
