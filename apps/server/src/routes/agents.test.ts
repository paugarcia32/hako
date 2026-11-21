import {
  AgentListResponse,
  AgentOperationPage,
  AppSettings,
  ItemSummary,
  OperationDetail,
  operationIdHeader,
  SessionUndoResponse,
  TrashListResponse,
  UndoResponse,
} from "@hako/schemas";
import { describe, expect, it } from "vitest";
import { apiClient, createTestApiKey, createTestContainer, signUpOwner } from "../testing/index.js";

async function setUp() {
  const { app } = createTestContainer();
  const { cookie } = await signUpOwner(app);
  const api = apiClient(app, cookie);
  const created = await createTestApiKey(app, cookie, "reorganize");
  const key = apiClient(app, created.key);
  const saved = await key.post("/api/items", { url: "https://example.com/agent" });
  const item = ItemSummary.parse(await saved.json());
  const operationId = saved.headers.get(operationIdHeader) ?? "";
  return { api, key, keyId: created.id, item, operationId };
}

describe("agent history routes", () => {
  it("refuses API keys on every route", async () => {
    const { key, keyId, operationId } = await setUp();

    const responses = [
      await key.get("/api/agents"),
      await key.get(`/api/agents/${keyId}/operations`),
      await key.post(`/api/agents/${keyId}/sessions/${operationId}/undo`, {}),
      await key.get(`/api/operations/${operationId}`),
    ];

    expect(responses.map((r) => r.status)).toEqual([403, 403, 403, 403]);
    for (const res of responses) {
      expect(await res.json()).toMatchObject({ error: { code: "session_required" } });
    }
  });

  it("answers 404 for an unknown key, operation or session", async () => {
    const { api, keyId } = await setUp();

    expect((await api.get("/api/agents/nope/operations")).status).toBe(404);
    expect((await api.get("/api/operations/nope")).status).toBe(404);
    expect((await api.post(`/api/agents/${keyId}/sessions/nope/undo`, {})).status).toBe(404);
    expect((await api.post("/api/agents/nope/sessions/nope/undo", {})).status).toBe(404);
  });

  it("rejects an empty cursor", async () => {
    const { api, keyId } = await setUp();

    expect((await api.get(`/api/agents/${keyId}/operations?cursor=`)).status).toBe(400);
  });

  it("lists what a key did, shows each operation and undoes it", async () => {
    const { api, keyId, item, operationId } = await setUp();

    const agents = AgentListResponse.parse(await (await api.get("/api/agents")).json());
    expect(agents.agents).toMatchObject([{ id: keyId, deleted: false, recentActions: 1 }]);
    expect(agents.agents[0]?.lastActivityAt).toBeDefined();

    const page = AgentOperationPage.parse(
      await (await api.get(`/api/agents/${keyId}/operations`)).json(),
    );
    expect(page.agent.id).toBe(keyId);
    expect(page.operations).toMatchObject([
      {
        id: operationId,
        targets: [{ type: "item", id: item.id, state: "live" }],
        targetCount: 1,
        session: { id: operationId, size: 1, position: 1 },
      },
    ]);

    const detail = OperationDetail.parse(
      await (await api.get(`/api/operations/${operationId}`)).json(),
    );
    expect(detail).toMatchObject({ canUndo: true, operation: { id: operationId } });
    expect(detail.changes.length).toBeGreaterThan(0);
    expect(detail.undoBlockedReason).toBeUndefined();

    const undone = await api.post(`/api/operations/${operationId}/undo`, {});
    expect(undone.status).toBe(200);
    UndoResponse.parse(await undone.json());

    const after = OperationDetail.parse(
      await (await api.get(`/api/operations/${operationId}`)).json(),
    );
    expect(after).toMatchObject({ canUndo: false, undoBlockedReason: "already_undone" });
    expect(after.operation.undoneAt).toBeDefined();
    const trash = TrashListResponse.parse(await (await api.get("/api/trash")).json());
    expect(trash.itemCount).toBe(1);
  });

  it("undoes a whole session", async () => {
    const { api, key, keyId, operationId } = await setUp();
    await key.post("/api/items", { url: "https://example.com/second" });

    const res = await api.post(`/api/agents/${keyId}/sessions/${operationId}/undo`, {});

    expect(res.status).toBe(200);
    const body = SessionUndoResponse.parse(await res.json());
    expect(body.undone).toHaveLength(2);
    expect(body.skipped).toEqual([]);
  });
});

describe("agent session gap setting", () => {
  it("rejects a gap outside 5 to 1440 minutes and stores a valid one", async () => {
    const { api } = await setUp();

    expect((await api.patch("/api/settings", { agentSessionGapMinutes: 3 })).status).toBe(400);
    const res = await api.patch("/api/settings", { agentSessionGapMinutes: 60 });

    expect(res.status).toBe(200);
    expect(AppSettings.parse(await res.json()).agentSessionGapMinutes).toBe(60);
  });
});
