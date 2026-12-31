import { CreateProjectInput } from "@hako/schemas";
import { defineTool } from "../define-tool.js";
import { describeProject } from "../describe-project.js";
import { savedContent } from "../saved-content.js";

export const createProject = defineTool({
  name: "create_project",
  level: "reorganize",
  title: "Create a project",
  description:
    "Create a project to group items. Look at list_projects_and_tags first: names can't repeat, and one that exists may do. Then move items into it with organize_items. The user can undo it.",
  input: CreateProjectInput,
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  run({ actor, services }, input) {
    const project = services.projects.create(actor, input);
    return `Created.\n${savedContent(describeProject(project))}`;
  },
});
