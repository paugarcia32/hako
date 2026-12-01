import { FieldDiff } from "@hako/ui";

export const Changes = () => (
  <div style={{ maxWidth: 448, display: "flex", flexDirection: "column", gap: 16 }}>
    <FieldDiff field="Title" from="Notes on running SQLite" to="Notes on running SQLite in production" />
    <FieldDiff field="Project" from="infra" to="hako" />
    <FieldDiff field="Description" to="WAL mode, streaming backups, and the pragmas worth setting." />
    <FieldDiff field="Note" from="Check the backup section again." />
  </div>
);
