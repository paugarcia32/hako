import type { ExportEntry } from "../models/export-entry.js";
import type { FolderNode } from "../models/folder-node.js";
import { escapeHtml } from "./escape-html.js";

const seconds = (date: Date): number => Math.floor(date.getTime() / 1000);

function buildTree(entries: readonly ExportEntry[]): FolderNode {
  const root: FolderNode = { entries: [], children: new Map() };
  for (const entry of entries) {
    let node = root;
    for (const name of entry.folders) {
      let child = node.children.get(name);
      if (!child) {
        child = { entries: [], children: new Map() };
        node.children.set(name, child);
      }
      node = child;
    }
    node.entries.push(entry);
  }
  return root;
}

function renderEntry(entry: ExportEntry, indent: string): string[] {
  const attributes = [
    `HREF="${escapeHtml(entry.url)}"`,
    `ADD_DATE="${seconds(entry.createdAt)}"`,
    `LAST_MODIFIED="${seconds(entry.updatedAt ?? entry.createdAt)}"`,
  ];
  if (entry.tags.length > 0) attributes.push(`TAGS="${escapeHtml(entry.tags.join(","))}"`);
  if (entry.status === "inbox") attributes.push('TOREAD="1"');
  const lines = [
    `${indent}<DT><A ${attributes.join(" ")}>${escapeHtml(entry.title ?? entry.url)}</A>`,
  ];
  if (entry.note) lines.push(`${indent}<DD>${escapeHtml(entry.note)}`);
  return lines;
}

function renderNode(node: FolderNode, depth: number): string[] {
  const indent = "    ".repeat(depth);
  const lines: string[] = [];
  for (const [name, child] of node.children) {
    lines.push(
      `${indent}<DT><H3>${escapeHtml(name)}</H3>`,
      `${indent}<DL><p>`,
      ...renderNode(child, depth + 1),
      `${indent}</DL><p>`,
    );
  }
  for (const entry of node.entries) lines.push(...renderEntry(entry, indent));
  return lines;
}

export function buildNetscape(entries: readonly ExportEntry[]): string {
  return [
    "<!DOCTYPE NETSCAPE-Bookmark-file-1>",
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    "<TITLE>Bookmarks</TITLE>",
    "<H1>Bookmarks</H1>",
    "<DL><p>",
    ...renderNode(buildTree(entries), 1),
    "</DL><p>",
    "",
  ].join("\n");
}
