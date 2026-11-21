export type TranscriptBlock =
  | { kind: "chapter"; start: number; title: string }
  | { kind: "paragraph"; start: number; text: string };
