import { useCallback, useEffect, useRef, useState } from "react";
import type { YouTubePlayer } from "../models/youtube-player.js";
import { currentTimeOf } from "./youtube-player-message.js";

export const youtubeOrigin = "https://www.youtube-nocookie.com";

// Talks to the embedded player over postMessage (`enablejsapi=1`), so the IFrame API script is
// never loaded.
export function useYouTubePlayer(): YouTubePlayer {
  const frame = useRef<HTMLIFrameElement>(null);
  const [currentTime, setCurrentTime] = useState<number | undefined>();

  const send = useCallback((message: object) => {
    frame.current?.contentWindow?.postMessage(JSON.stringify(message), youtubeOrigin);
  }, []);

  const listen = useCallback(() => {
    send({ event: "listening", id: 1, channel: "widget" });
  }, [send]);

  const seekTo = useCallback(
    (seconds: number) => {
      send({ event: "command", func: "seekTo", args: [seconds, true] });
      send({ event: "command", func: "playVideo", args: [] });
      setCurrentTime(Math.max(1, Math.floor(seconds)));
    },
    [send],
  );

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== youtubeOrigin || event.source !== frame.current?.contentWindow) return;
      const time = currentTimeOf(event.data);
      if (time !== undefined && time > 0) setCurrentTime(Math.floor(time));
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return { frame, listen, seekTo, currentTime };
}
