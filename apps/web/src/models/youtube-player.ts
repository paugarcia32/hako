import type { RefObject } from "react";

export type YouTubePlayer = {
  frame: RefObject<HTMLIFrameElement | null>;
  // Call when the iframe has loaded so the player starts reporting its time.
  listen(): void;
  seekTo(seconds: number): void;
  // Moves to the time and leaves the video paused.
  seekPaused(seconds: number): void;
  // True once the player has answered, so commands reach it.
  ready: boolean;
  // Whole seconds; undefined until the video has played.
  currentTime: number | undefined;
};
