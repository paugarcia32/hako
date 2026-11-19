export type QueryRewrite = {
  key: "project" | "tag";
  from: string[];
  to: string;
  reason: "project.renamed" | "tag.renamed" | "tag.merged";
};
