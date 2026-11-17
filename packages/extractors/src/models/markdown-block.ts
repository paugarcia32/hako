export type MarkdownBlock =
  | { kind: "heading"; level: number; text: string }
  | { kind: "code"; text: string }
  | { kind: "paragraph"; text: string };
