export type FileIntakeOptions = {
  onFile(file: File): void;
  onImportFile(file: File): void;
  onUnsupported(file: File): void;
  onLink(url: string): void;
};
