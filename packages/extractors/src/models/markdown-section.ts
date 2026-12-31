export type MarkdownSection = {
  title?: string;
  level?: number;
  // Where it starts in the markdown, with line endings as "\n".
  offset: number;
  text: string;
};
