import { z } from "zod";
import { defineTool } from "../define-tool.js";
import { describeProject } from "../describe-project.js";
import { oneLine, savedContent } from "../saved-content.js";

const maxTags = 200;

export const listProjectsAndTags = defineTool({
  name: "list_projects_and_tags",
  level: "read",
  title: "List projects and tags",
  description:
    "The user's projects, with their ids, and their most used tags, with how many items each has. Look here before you pick a project or a tag, and prefer tags that exist.",
  input: z.object({}),
  annotations: { readOnlyHint: true, openWorldHint: false },
  run({ services }) {
    const projects = services.projects.list().map((p) => `- ${describeProject(p)}`);
    const all = services.tags.list({ filter: "all", sort: "most_used" });
    const tags = all.slice(0, maxTags).map((tag) => `- ${oneLine(tag.name)} (${tag.itemCount})`);
    const title = all.length > maxTags ? `Tags (${maxTags} of ${all.length})` : "Tags";
    return savedContent(
      `Projects:\n${projects.join("\n") || "none"}\n\n${title}:\n${tags.join("\n") || "none"}`,
    );
  },
});
