import { DiscoveredFeedOption } from "@hako/ui";
import { useState } from "react";

export const FoundFeeds = () => {
  const [picked, setPicked] = useState("atom");
  return (
    <fieldset style={{ border: 0, margin: 0, padding: 0, maxWidth: 448, display: "flex", flexDirection: "column", gap: 8 }}>
      <DiscoveredFeedOption
        name="found-feeds"
        value="atom"
        checked={picked === "atom"}
        onSelect={setPicked}
        title="Slow Build · All posts"
        url="slowbuild.dev/atom.xml"
        format="Atom"
        detail="About 3 posts a month · last one 4 days ago"
      />
      <DiscoveredFeedOption
        name="found-feeds"
        value="rss"
        checked={picked === "rss"}
        onSelect={setPicked}
        title="Slow Build · Short notes"
        url="slowbuild.dev/notes/rss.xml"
        format="RSS"
        detail="About 12 posts a month · last one yesterday"
      />
    </fieldset>
  );
};
