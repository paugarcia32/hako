import type { ExportScopeRecord, FileKind, ItemStatus, ItemType, NoteAuthor } from "@hako/db";

export type HakoArchiveManifest = {
  format: "hako-export";
  version: 1;
  exportedAt: string;
  scope: ExportScopeRecord;
  counts: { items: number; files: number };
  projects: { name: string; description?: string; color: string; icon: string }[];
};

export type HakoArchiveNote = {
  author: NoteAuthor;
  authorName?: string;
  bodyMd: string;
  createdAt: string;
  updatedAt: string;
};

export type HakoArchiveItem = {
  id: string;
  type: ItemType;
  url?: string;
  title: string;
  description?: string;
  siteName?: string;
  author?: string;
  publishedAt?: string;
  status: ItemStatus;
  project?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  readAt?: string;
  archivedAt?: string;
  notes: HakoArchiveNote[];
  content?: string;
  transcript?: {
    language: string;
    auto: boolean;
    segments: { start: number; text: string }[];
    chapters: { start: number; title: string }[];
  };
  file?: {
    path: string;
    kind: FileKind;
    mime: string;
    bytes: number;
    pages?: number;
    originUrl?: string;
  };
};
