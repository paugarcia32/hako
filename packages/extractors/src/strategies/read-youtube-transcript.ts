import { Defuddle } from "defuddle/node";
import { z } from "zod";
import { parseDocument } from "../extract/parse-document.js";
import { CaptionTrack } from "../models/caption-track.js";
import type { ExtractedTranscript, TranscriptChapter } from "../models/extracted-transcript.js";
import type { ExtractionLogger } from "../models/extraction-logger.js";
import type { FetchApi } from "../models/fetch-api.js";
import type { FetchedPage } from "../models/fetched-page.js";
import { readScriptJson } from "./read-script-json.js";

const PlayerResponse = z.object({
  captions: z
    .object({
      playerCaptionsTracklistRenderer: z.object({ captionTracks: z.array(CaptionTrack) }),
    })
    .optional(),
  videoDetails: z
    .object({
      shortDescription: z.string().optional(),
    })
    .optional(),
});

const youtubeHosts = new Set(["www.youtube.com", "youtube.com", "m.youtube.com", "youtu.be"]);

export function isYoutubeVideoPage(url: string): boolean {
  if (!URL.canParse(url)) return false;
  const { hostname, pathname } = new URL(url);
  if (!youtubeHosts.has(hostname)) return false;
  if (hostname === "youtu.be") return pathname.length > 1;
  return pathname === "/watch" || pathname.startsWith("/shorts/");
}

function sameLanguage(a: string, b: string): boolean {
  return a.toLowerCase().split("-")[0] === b.toLowerCase().split("-")[0];
}

function normalizeChapters(chapters: TranscriptChapter[]): TranscriptChapter[] {
  const sorted = chapters.toSorted((a, b) => a.start - b.start);
  const unique = sorted.filter((chapter, i) => chapter.start > (sorted[i - 1]?.start ?? -1));
  return unique.length >= 2 ? unique : [];
}

const timestampLine = /^[\s([]*((?:\d{1,2}:)?\d{1,2}:\d{2})[\s)\]]*[-–—:.|]*\s*(.+)$/;

function toSeconds(stamp: string): number {
  return stamp.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}

function chaptersFromDescription(description: string | undefined): TranscriptChapter[] {
  if (!description) return [];
  const found: TranscriptChapter[] = [];
  for (const line of description.split(/\r?\n/)) {
    const match = timestampLine.exec(line);
    if (match?.[1] && match[2]) found.push({ start: toSeconds(match[1]), title: match[2].trim() });
  }
  return found[0]?.start === 0 ? normalizeChapters(found) : [];
}

const transcriptHeading = /^###\s+(.+)$/;
const transcriptLine = /^\*\*((?:\d+:)?\d{1,2}:\d{2})\*\*\s*·\s*(.+)$/;

// Reads Defuddle's transcript text: `### Chapter` headings and `**m:ss** · text` lines.
function parseTranscript(text: string): Pick<ExtractedTranscript, "segments" | "chapters"> {
  const segments: ExtractedTranscript["segments"] = [];
  const chapters: TranscriptChapter[] = [];
  let pendingTitle: string | undefined;
  for (const line of text.split(/\r?\n/)) {
    const heading = transcriptHeading.exec(line)?.[1]?.trim();
    if (heading) {
      pendingTitle = heading;
      continue;
    }
    const match = transcriptLine.exec(line);
    const segmentText = match?.[2]?.replace(/\s+/g, " ").trim();
    if (!match?.[1] || !segmentText) continue;
    const start = toSeconds(match[1]);
    segments.push({ start, text: segmentText });
    if (pendingTitle) chapters.push({ start, title: pendingTitle });
    pendingTitle = undefined;
  }
  return { segments, chapters: normalizeChapters(chapters) };
}

function hasManualTrack(tracks: CaptionTrack[], language: string): boolean {
  return tracks.some((track) => track.kind !== "asr" && sameLanguage(track.languageCode, language));
}

function readPlayer(html: string): z.infer<typeof PlayerResponse> | undefined {
  const parsed = PlayerResponse.safeParse(readScriptJson(html, "ytInitialPlayerResponse"));
  return parsed.success ? parsed.data : undefined;
}

// A YouTube video's transcript with its chapters, from Defuddle's YouTube extractor. Its
// requests go through `fetchApi`. Best effort: any failure means no transcript.
export async function readYoutubeTranscript(
  page: FetchedPage,
  fetchApi: FetchApi,
  logger?: ExtractionLogger,
): Promise<ExtractedTranscript | undefined> {
  if (!isYoutubeVideoPage(page.url)) return undefined;
  try {
    const document = parseDocument(page.html, page.url);
    const result = await Defuddle(document, page.url, {
      markdown: false,
      useAsync: true,
      fetch: fetchApi,
    });
    const text = result.variables?.transcript;
    const { segments, chapters } = parseTranscript(text ?? "");
    if (segments.length === 0) {
      logger?.debug({ host: "youtube" }, "The video has no readable transcript");
      return undefined;
    }
    const player = readPlayer(page.html);
    const language = result.language.trim() || "en";
    const tracks = player?.captions?.playerCaptionsTracklistRenderer.captionTracks ?? [];
    return {
      language,
      auto: !hasManualTrack(tracks, language),
      segments,
      chapters:
        chapters.length > 0
          ? chapters
          : chaptersFromDescription(player?.videoDetails?.shortDescription),
    };
  } catch (err) {
    logger?.debug(
      { host: "youtube", error: err instanceof Error ? err.name : "unknown" },
      "Reading the transcript failed",
    );
    return undefined;
  }
}
