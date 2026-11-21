import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ExtractionLogger } from "../models/extraction-logger.js";
import type { FetchApi } from "../models/fetch-api.js";
import { readYoutubeTranscript } from "./read-youtube-transcript.js";

const read = (name: string) =>
  readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");
const watchUrl = "https://www.youtube.com/watch?v=abcDEF12345";
const watch = { url: watchUrl, html: read("youtube-captions-watch.html") };
const playerJson = read("youtube-player.json");
const captionsXml = read("youtube-captions.srv3.xml");
const nextJson = read("youtube-next.json");

type Served = { player?: string; next?: string; captions?: string; failWith?: Error };

function fakeYoutube(served: Served = {}) {
  const { player = playerJson, next = nextJson, captions = captionsXml } = served;
  const requests: { method: string; url: string }[] = [];
  const fetchApi: FetchApi = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = init?.method ?? "GET";
    requests.push({ method, url });
    if (served.failWith) throw served.failWith;
    if (method === "POST" && url.includes("/youtubei/v1/player")) return new Response(player);
    if (method === "POST" && url.includes("/youtubei/v1/next")) return new Response(next);
    if (method === "GET" && url.includes("/api/timedtext")) return new Response(captions);
    return new Response("", { status: 404 });
  };
  return { fetchApi, requests };
}

function watchWith(player: object, data: object = {}) {
  return {
    url: watchUrl,
    html: `<html lang="fr"><body><script>var ytInitialPlayerResponse = ${JSON.stringify(player)};</script><script>var ytInitialData = ${JSON.stringify(data)};</script></body></html>`,
  };
}

const track = (languageCode: string, kind?: string) => ({
  baseUrl: `https://www.youtube.com/api/timedtext?lang=${languageCode}`,
  languageCode,
  ...(kind && { kind }),
});

const withTracks = (...tracks: object[]) => ({
  captions: { playerCaptionsTracklistRenderer: { captionTracks: tracks } },
});

const autoOnly = JSON.stringify(withTracks(track("en", "asr")));

describe("readYoutubeTranscript", () => {
  it("reads the manual track in the video language, with chapters", async () => {
    const { fetchApi, requests } = fakeYoutube();

    const transcript = await readYoutubeTranscript(watch, fetchApi);

    expect(transcript).toEqual({
      language: "en-GB",
      auto: false,
      segments: [
        { start: 0, text: "Hey everyone, welcome back today we build a keyboard." },
        { start: 6, text: "Tom & Jerry's board." },
        { start: 190, text: "First, the PCB." },
        { start: 1245, text: "Now the firmware." },
      ],
      chapters: [
        { start: 0, title: "Intro" },
        { start: 190, title: "Designing the PCB" },
        { start: 1245, title: "Firmware" },
      ],
    });
    expect(requests.some((r) => r.method === "POST" && r.url.includes("/player"))).toBe(true);
  });

  it("marks the transcript as automatic when the video has no manual track in its language", async () => {
    const page = watchWith(withTracks(track("en", "asr"), track("fr")));
    const { fetchApi } = fakeYoutube({ player: autoOnly });

    const transcript = await readYoutubeTranscript(page, fetchApi);

    expect(transcript).toMatchObject({ language: "en", auto: true });
  });

  it("falls back to chapters from the description timestamps", async () => {
    const { fetchApi } = fakeYoutube({ next: "{}" });

    const transcript = await readYoutubeTranscript(watch, fetchApi);

    expect(transcript?.chapters).toEqual([
      { start: 0, title: "Intro" },
      { start: 190, title: "The PCB" },
      { start: 1245, title: "Firmware" },
    ]);
  });

  it("ignores description timestamps that do not start at 0:00 or are a single line", async () => {
    const page = (shortDescription: string) =>
      watchWith({ ...withTracks(track("en")), videoDetails: { shortDescription } });
    const { fetchApi } = fakeYoutube({ next: "{}" });

    const late = await readYoutubeTranscript(page("1:00 Intro\n2:00 Next"), fetchApi);
    const single = await readYoutubeTranscript(page("0:00 Start"), fetchApi);

    expect(late?.chapters).toEqual([]);
    expect(single?.chapters).toEqual([]);
  });

  it("returns nothing for pages that are not YouTube videos", async () => {
    const { fetchApi, requests } = fakeYoutube();

    const transcript = await readYoutubeTranscript(
      { ...watch, url: "https://example.com/watch?v=1" },
      fetchApi,
    );

    expect(transcript).toBeUndefined();
    expect(requests).toEqual([]);
  });

  it.each(["https://youtu.be/abcDEF12345", "https://www.youtube.com/shorts/abcDEF12345"])(
    "handles %s",
    async (url) => {
      const transcript = await readYoutubeTranscript({ ...watch, url }, fakeYoutube().fetchApi);

      expect(transcript?.segments).toHaveLength(4);
    },
  );

  it("returns nothing when the video has no captions", async () => {
    const page = watchWith({ videoDetails: { shortDescription: "0:00 a\n1:00 b" } });
    const { fetchApi } = fakeYoutube({ player: "{}" });

    expect(await readYoutubeTranscript(page, fetchApi)).toBeUndefined();
  });

  it("returns nothing, and logs at debug without content, when the requests fail", async () => {
    const logged: string[] = [];
    const logger: ExtractionLogger = {
      debug: (fields, message) => logged.push(`${message} ${JSON.stringify(fields)}`),
    };

    const failed = await readYoutubeTranscript(
      watch,
      fakeYoutube({ failWith: new Error("boom: secret text") }).fetchApi,
      logger,
    );
    const empty = await readYoutubeTranscript(
      watch,
      fakeYoutube({ captions: "" }).fetchApi,
      logger,
    );

    expect([failed, empty]).toEqual([undefined, undefined]);
    expect(logged).toHaveLength(2);
    expect(logged.join()).not.toContain("secret text");
  });
});
