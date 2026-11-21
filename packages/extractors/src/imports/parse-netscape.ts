import { Parser } from "htmlparser2";
import type { NetscapeFolder } from "../models/netscape-folder.js";
import type { ParsedEntry } from "../models/parsed-entry.js";
import { blankToUndefined, cleanTags, isSkippableUrl, parseEpoch } from "./import-values.js";

const archivedTag = "linkding:bookmarks.archived";
const linkdingNotes = /\[linkding-notes\]([\s\S]*?)\[\/linkding-notes\]/;

function applyDescription(entry: ParsedEntry, text: string): void {
  const trimmed = text.trim();
  if (!trimmed) return;
  const linkding = linkdingNotes.exec(trimmed);
  if (linkding) {
    const note = blankToUndefined(linkding[1]);
    const rest = blankToUndefined(trimmed.replace(linkdingNotes, ""));
    if (note) entry.note = note;
    if (rest) entry.description = rest;
    return;
  }
  entry.note = trimmed;
}

export function parseNetscape(text: string): ParsedEntry[] {
  const entries: ParsedEntry[] = [];
  const frames: (NetscapeFolder | undefined)[] = [];
  let pendingFolder: NetscapeFolder | undefined;
  let folderAttributes: Record<string, string> = {};
  let folderText = "";
  let inFolderName = false;
  let titleText = "";
  let inDocumentTitle = false;
  let documentTitle = "";
  let current: ParsedEntry | undefined;
  let anchorText = "";
  let lastEntry: ParsedEntry | undefined;
  let described: ParsedEntry | undefined;
  let descriptionText = "";
  let inDescription = false;
  let blockquoteDepth = 0;

  const folderPath = (isRaindrop: boolean): string[] =>
    frames.flatMap((frame) =>
      frame?.name && !frame.container && !(isRaindrop && frame.name === "Unsorted")
        ? [frame.name]
        : [],
    );

  const endDescription = () => {
    if (inDescription && described) applyDescription(described, descriptionText);
    inDescription = false;
    descriptionText = "";
  };

  const parser = new Parser({
    onopentag(name, attributes) {
      if (name === "title") {
        inDocumentTitle = true;
        titleText = "";
        return;
      }
      if (name === "dt" || name === "dl" || name === "h3") endDescription();
      if (name === "h3") {
        // A <DD> after a folder describes the folder, not the link before it.
        lastEntry = undefined;
        inFolderName = true;
        folderText = "";
        folderAttributes = attributes;
      } else if (name === "dl") {
        frames.push(pendingFolder);
        pendingFolder = undefined;
      } else if (name === "a") {
        lastEntry = undefined;
        const href = attributes.href?.trim();
        if (!href || isSkippableUrl(href)) return;
        const entry: ParsedEntry = { url: href, tags: [], folders: [], dropped: {} };
        const addedAt = parseEpoch(attributes.add_date);
        if (addedAt) entry.addedAt = addedAt;
        const tags = cleanTags((attributes.tags ?? "").split(","));
        if (tags.includes(archivedTag)) entry.status = "archived";
        else if (attributes.toread === "1") entry.status = "inbox";
        entry.tags = tags.filter((tag) => tag !== archivedTag);
        const cover = blankToUndefined(attributes["data-cover"]);
        if (cover) entry.imageUrl = cover;
        if (attributes["data-important"] === "true") entry.dropped.favorite = true;
        if (attributes.private === "1") entry.dropped.private = true;
        current = entry;
        anchorText = "";
      } else if (name === "dd") {
        inDescription = true;
        descriptionText = "";
        described = lastEntry;
        blockquoteDepth = 0;
      } else if (name === "blockquote" && inDescription && described) {
        blockquoteDepth += 1;
        described.dropped.highlights = (described.dropped.highlights ?? 0) + 1;
      }
    },
    ontext(data) {
      if (inDocumentTitle) titleText += data;
      else if (inFolderName) folderText += data;
      else if (current) anchorText += data;
      else if (inDescription && blockquoteDepth === 0) descriptionText += data;
    },
    onclosetag(name) {
      if (name === "title") {
        inDocumentTitle = false;
        documentTitle = titleText;
      } else if (name === "h3") {
        inFolderName = false;
        pendingFolder = {
          name: folderText.trim(),
          container:
            folderAttributes.personal_toolbar_folder === "true" ||
            folderAttributes.unfiled_bookmarks_folder === "true",
        };
      } else if (name === "dl") {
        endDescription();
        frames.pop();
      } else if (name === "a" && current) {
        const title = blankToUndefined(anchorText);
        if (title) current.title = title;
        current.folders = folderPath(/raindrop/i.test(documentTitle));
        entries.push(current);
        lastEntry = current;
        current = undefined;
      } else if (name === "blockquote" && blockquoteDepth > 0) {
        blockquoteDepth -= 1;
      }
    },
  });
  parser.write(text.replace(/^﻿/, ""));
  parser.end();
  endDescription();
  return entries;
}
