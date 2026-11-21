import type { RefObject } from "react";

export type YouTubePlayer = {
  frame: RefObject<HTMLIFrameElement | null>;
  // Call when the iframe has loaded so the player starts reporting its time.
  listen(): void;
  seekTo(seconds: number): void;
  // Whole seconds; undefined until the video has played.
  currentTime: number | undefined;
};
