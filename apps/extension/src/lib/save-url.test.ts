import type { ItemSummary } from "@hako/schemas";
import { createHakoClient } from "@hako/sdk";
import { describe, expect, it } from "vitest";
import { saveUrl } from "./save-url.js";

const item: ItemSummary = {
  id: "item-1",
  url: "https://example.com/",
  title: "example.com",
  untitled: true,
  type: "link",
  status: "inbox",
  tags: [],
  suggestedTags: [],
  createdBy: "apiKey:Browser extension",
  fetchStatus: "pending",
  createdAt: "2026-11-18T10:00:00.000Z",
  updatedAt: "2026-11-18T10:00:00.000Z",
};

function clientAnswering(respond: () => Response) {
  const requests: Request[] = [];
  const client = createHakoClient({
    baseUrl: "https://hako.example.com",
    auth: { kind: "bearer", apiKey: "hako_key" },
    fetch: async (input, init) => {
      requests.push(new Request(input, init));
      return respond();
    },
  });
  return { client, requests };
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("saveUrl", () => {
  it("asks to connect when there is no server configured", async () => {
    expect(await saveUrl(undefined, "https://example.com/")).toEqual({ kind: "notConfigured" });
  });

  it("refuses restricted pages without sending a request", async () => {
    const { client, requests } = clientAnswering(() => json(item, 201));

    expect(await saveUrl(client, "chrome://settings")).toEqual({ kind: "restricted" });
    expect(requests).toHaveLength(0);
  });

  it.each([
    [201, true],
    [200, false],
  ])("a %i answer is saved with created %s", async (status, created) => {
    const { client, requests } = clientAnswering(() => json(item, status));

    expect(await saveUrl(client, "https://example.com/")).toEqual({ kind: "saved", created, item });
    expect(await requests[0]?.json()).toEqual({ url: "https://example.com/" });
  });

  it.each([
    [401, { error: { code: "invalid_api_key", message: "Revoked" } }, "invalidKey"],
    [403, { error: { code: "insufficient_level", message: "No" } }, "insufficientLevel"],
  ] as const)("maps a %i answer to %s", async (status, body, kind) => {
    const { client } = clientAnswering(() => json(body, status));

    const outcome = await saveUrl(client, "https://example.com/");

    expect(outcome).toMatchObject({ kind: "error", error: { kind } });
  });

  it("reports an unreachable server", async () => {
    const client = createHakoClient({
      baseUrl: "https://hako.example.com",
      auth: { kind: "bearer", apiKey: "hako_key" },
      fetch: async () => {
        throw new TypeError("Failed to fetch");
      },
    });

    const outcome = await saveUrl(client, "https://example.com/");

    expect(outcome).toMatchObject({ kind: "error", error: { kind: "unreachable" } });
  });

  it("reports a server that isn't Hako", async () => {
    const { client } = clientAnswering(() => new Response("<html></html>", { status: 200 }));

    const outcome = await saveUrl(client, "https://example.com/");

    expect(outcome).toMatchObject({ kind: "error", error: { kind: "notHako" } });
  });
});
