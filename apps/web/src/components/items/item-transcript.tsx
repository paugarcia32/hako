import { cx } from "@hako/ui";
import { useEffect, useMemo, useRef } from "react";
import { formatDuration } from "../../lib/format.js";
import { activeParagraphIndex, groupTranscript } from "../../lib/group-transcript.js";
import { languageName } from "../../lib/language-name.js";
import type { TranscriptChapter } from "../../models/transcript-chapter.js";
import type { TranscriptSegment } from "../../models/transcript-segment.js";

type Props = {
  language: string;
  auto: boolean;
  segments: TranscriptSegment[];
  chapters: TranscriptChapter[];
  // Seconds the player is at; undefined before it has played.
  currentTime: number | undefined;
  // Time to show and scroll to when opened from a search result.
  at?: number;
  // Without it the timestamps are plain text (a video with no player).
  onSeek?(seconds: number): void;
};

const timestampClass = "pt-1 text-left font-mono text-mono-xs";

export function ItemTranscript({
  language,
  auto,
  segments,
  chapters,
  currentTime,
  at,
  onSeek,
}: Props) {
  const blocks = useMemo(() => groupTranscript(segments, chapters), [segments, chapters]);
  const active = activeParagraphIndex(blocks, (onSeek ? currentTime : undefined) ?? at);
  const target = useRef<HTMLDivElement>(null);
  const targetIndex = activeParagraphIndex(blocks, at);

  useEffect(() => {
    if (at === undefined) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.current?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  }, [at]);
  const details = [auto ? "Auto-generated" : undefined, languageName(language)]
    .filter(Boolean)
    .join(" · ");

  return (
    <section aria-label="Transcript" className="flex flex-col gap-1 px-4 pt-4 pb-8">
      <div className="flex items-center justify-between px-2 pb-2">
        <h2 className="text-tertiary text-xs-medium">Transcript</h2>
        <span className="text-tertiary text-xs">{details}</span>
      </div>
      {blocks.map((block, index) =>
        block.kind === "chapter" ? (
          <h3 key={`chapter-${block.start}`} className="mx-2 mt-2 mb-1 text-primary text-reader-h2">
            {block.title}
          </h3>
        ) : (
          <div
            key={`paragraph-${block.start}`}
            ref={index === targetIndex ? target : null}
            className={cx(
              "grid grid-cols-[auto_1fr] gap-x-3 rounded-md p-2",
              index === active && "bg-hover",
            )}
          >
            <span className="w-12">
              {onSeek ? (
                <button
                  type="button"
                  aria-label={`Play from ${formatDuration(Math.floor(block.start))}`}
                  onClick={() => onSeek(block.start)}
                  className={cx(
                    timestampClass,
                    "cursor-pointer rounded-sm text-accent hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring",
                  )}
                >
                  {formatDuration(Math.floor(block.start))}
                </button>
              ) : (
                <span className={cx(timestampClass, "block text-tertiary")}>
                  {formatDuration(Math.floor(block.start))}
                </span>
              )}
            </span>
            <p className="text-primary text-reader-body">{block.text}</p>
          </div>
        ),
      )}
    </section>
  );
}
