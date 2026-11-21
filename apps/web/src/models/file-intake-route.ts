export type FileIntakeRoute = {
  kind: "import" | "file" | "unsupported";
  file: File;
};
