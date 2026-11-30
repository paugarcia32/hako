export type ShareState =
  | { kind: "reading" }
  | { kind: "saving"; label: string }
  | { kind: "noLink"; text?: string | undefined }
  | { kind: "unsupported"; fileName: string }
  | { kind: "gone" }
  | { kind: "failed"; label: string; message: string };
