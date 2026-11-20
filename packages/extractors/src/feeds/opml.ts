import { ValidationError } from "@hako/errors";
import { generateOpml, type Opml, parseOpml as parseOpmlDocument } from "feedsmith";
import type { OpmlFeed } from "../models/opml-feed.js";

type Outline = Opml.Outline<string>;

function flatten(outlines: Outline[] | undefined): Outline[] {
  return (outlines ?? []).flatMap((o) => (o.xmlUrl ? [o] : flatten(o.outlines)));
}

// Folders are ignored: every outline with an xmlUrl becomes one feed.
export function parseOpml(xml: string): OpmlFeed[] {
  let document: Opml.Document<string>;
  try {
    document = parseOpmlDocument(xml);
  } catch (err) {
    throw new ValidationError("invalid_opml", "This file is not a valid OPML file", undefined, {
      cause: err,
    });
  }
  return flatten(document.body?.outlines).map((o): OpmlFeed => {
    const feed: OpmlFeed = { url: (o.xmlUrl ?? "").trim() };
    const title = (o.title ?? o.text)?.trim();
    if (title) feed.title = title;
    if (o.htmlUrl) feed.siteUrl = o.htmlUrl;
    return feed;
  });
}

export function buildOpml(feeds: OpmlFeed[], createdAt: Date): string {
  return generateOpml({
    head: { title: "Hako feeds", dateCreated: createdAt.toUTCString() },
    body: {
      outlines: feeds.map((f): Outline => {
        const outline: Outline = { text: f.title ?? f.url, type: "rss", xmlUrl: f.url };
        if (f.title) outline.title = f.title;
        if (f.siteUrl) outline.htmlUrl = f.siteUrl;
        return outline;
      }),
    },
  });
}
