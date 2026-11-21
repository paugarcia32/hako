import { YouTubePlayerMessage } from "../models/youtube-player-message.js";

// Messages from the player arrive as JSON strings; anything else on the window is not ours.
export function currentTimeOf(data: unknown): number | undefined {
  if (typeof data !== "string") return undefined;
  let json: unknown;
  try {
    json = JSON.parse(data);
  } catch {
    return undefined;
  }
  const message = YouTubePlayerMessage.safeParse(json);
  return message.success ? message.data.info?.currentTime : undefined;
}
