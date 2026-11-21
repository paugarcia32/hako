import { youtubeOrigin } from "../../lib/use-youtube-player.js";
import type { YouTubePlayer } from "../../models/youtube-player.js";

type Props = { videoId: string; title: string; player: YouTubePlayer };

export function ItemVideoPlayer({ videoId, title, player }: Props) {
  const params = new URLSearchParams({ enablejsapi: "1", origin: window.location.origin });
  return (
    <iframe
      ref={player.frame}
      title={`Video player: ${title}`}
      src={`${youtubeOrigin}/embed/${videoId}?${params}`}
      allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      onLoad={player.listen}
      className="aspect-video w-full rounded-lg border bg-hover"
    />
  );
}
