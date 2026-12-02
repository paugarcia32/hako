export type FileIntakeOptions = {
  // Dropped files are saved straight away; pasted ones go through onFile.
  onDropFiles(files: File[]): void;
  onFile(file: File): void;
  onImportFile(file: File): void;
  onUnsupported(file: File): void;
  onLink(url: string): void;
};
