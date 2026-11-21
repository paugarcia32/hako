export type FileIntakeOptions = {
  onFile(file: File): void;
  onUnsupported(file: File): void;
};
