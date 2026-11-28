import type { RefObject } from "react";

export type YouTubePlayer = {
  frame: RefObject<HTMLIFrameElement | null>;
  listen(): void;
  seekTo(seconds: number): void;
  seekPaused(seconds: number): void;
  ready: boolean;
  currentTime: number | undefined;
};
