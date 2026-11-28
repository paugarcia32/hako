import type { FileTextSource } from "./file-text-source.js";

export type FileTextPage = {
  page: number;
  source: FileTextSource;
  text: string;
};
