import { AddNoteToolInput } from "@hako/schemas";
import { defineTool } from "../define-tool.js";

export const addNote = defineTool({
  name: "add_note",
  level: "add",
  title: "Add a note",
  description:
    "Add a Markdown note to an item, signed by this agent. It never changes the user's own note, and you can't edit or delete it later.",
  input: AddNoteToolInput,
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  run({ actor, services }, { itemId, bodyMd }) {
    const note = services.notes.addAgentNote(actor, itemId, bodyMd);
    return `Note added (id ${note.id}).`;
  },
});
