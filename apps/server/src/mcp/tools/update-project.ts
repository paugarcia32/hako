import { UpdateProjectToolInput } from "@hako/schemas";
import { defineTool } from "../define-tool.js";
import { describeProject } from "../describe-project.js";
import { savedContent } from "../saved-content.js";

export const updateProject = defineTool({
  name: "update_project",
  level: "reorganize",
  title: "Edit a project",
  description:
    "Change the name, description, color or icon of a project. Only the fields you send change. The user can undo it.",
  input: UpdateProjectToolInput,
  annotations: {
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: true,
    openWorldHint: false,
  },
  run({ actor, services }, { id, ...changes }) {
    const project = services.projects.update(actor, id, changes);
    return `Updated.\n${savedContent(describeProject(project))}`;
  },
});
