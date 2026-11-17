import Markdown from "react-markdown";

type Props = { markdown: string };

// react-markdown never renders raw HTML from the page, and drops javascript: URLs.
export function MarkdownContent({ markdown }: Props) {
  return (
    <div className="markdown">
      <Markdown
        components={{
          a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noreferrer" />,
          img: ({ node: _node, ...props }) => (
            <img {...props} alt={props.alt ?? ""} loading="lazy" referrerPolicy="no-referrer" />
          ),
        }}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
