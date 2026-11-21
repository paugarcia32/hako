import { cx } from "@hako/ui";
import Markdown from "react-markdown";
import { linkTimestamps, secondsOfTimestampLink } from "../../lib/note-timestamps.js";

type Props = {
  markdown: string;
  // Smaller text, for notes.
  compact?: boolean;
  // Turns `12:40` style times into buttons that call this.
  onSeek?(seconds: number): void;
};

// react-markdown never renders raw HTML from the page, and drops javascript: URLs.
export function MarkdownContent({ markdown, compact, onSeek }: Props) {
  return (
    <div className={cx("reader", compact && "text-primary text-sm")}>
      <Markdown
        components={{
          a: ({ node: _node, ...props }) => {
            const seconds = onSeek ? secondsOfTimestampLink(props.href) : undefined;
            if (onSeek && seconds !== undefined) {
              return (
                <button
                  type="button"
                  onClick={() => onSeek(seconds)}
                  className="cursor-pointer rounded-sm font-mono text-accent text-mono-xs hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring"
                >
                  {props.children}
                </button>
              );
            }
            return <a {...props} target="_blank" rel="noreferrer" />;
          },
          img: ({ node: _node, ...props }) => (
            <img {...props} alt={props.alt ?? ""} loading="lazy" referrerPolicy="no-referrer" />
          ),
        }}
      >
        {onSeek ? linkTimestamps(markdown) : markdown}
      </Markdown>
    </div>
  );
}
