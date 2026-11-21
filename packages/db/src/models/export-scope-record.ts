export type ExportScopeRecord =
  | { kind: "library" }
  | { kind: "project"; projectId: string }
  | { kind: "query"; query: string };
