import {
  type AgentFeedPage,
  AgentFeedQuery,
  type AgentListResponse,
  type AgentOperationPage,
  AgentOperationPageQuery,
  type SessionUndoResponse,
} from "@hako/schemas";
import { Hono } from "hono";
import { currentActor } from "../http/current-actor.js";
import { currentServices } from "../http/current-services.js";
import { parseQuery } from "../http/parse-query.js";
import { requireSession } from "../http/require-session.js";
import type { AppEnv } from "../models/app-env.js";
import { toAgentFeedOperation } from "../presenters/agent-feed-operation.js";
import { toAgentOperation } from "../presenters/agent-operation.js";
import { toAgentSummary } from "../presenters/agent-summary.js";

export const agents = new Hono<AppEnv>()
  .use(requireSession)
  .get("/", (c) => {
    const body: AgentListResponse = {
      agents: currentServices(c).history.listAgents(currentActor(c)).map(toAgentSummary),
    };
    return c.json(body);
  })
  .get("/activity", (c) => {
    const { cursor, agent, since } = parseQuery(c, AgentFeedQuery);
    const feed = currentServices(c).history.listFeed(currentActor(c), {
      period: since,
      ...(agent && { agentId: agent }),
      ...(cursor && { cursor }),
    });
    const body: AgentFeedPage = { operations: feed.operations.map(toAgentFeedOperation) };
    if (feed.nextCursor) body.nextCursor = feed.nextCursor;
    return c.json(body);
  })
  .get("/:keyId/operations", (c) => {
    const { cursor } = parseQuery(c, AgentOperationPageQuery);
    const page = currentServices(c).history.listOperations(
      currentActor(c),
      c.req.param("keyId"),
      cursor,
    );
    const body: AgentOperationPage = {
      agent: toAgentSummary(page.agent),
      operations: page.operations.map(toAgentOperation),
    };
    if (page.nextCursor) body.nextCursor = page.nextCursor;
    return c.json(body);
  })
  .post("/:keyId/sessions/:sessionId/undo", (c) => {
    const keyId = c.req.param("keyId");
    const sessionId = c.req.param("sessionId");
    const body: SessionUndoResponse = currentServices(c).history.undoSession(
      currentActor(c),
      keyId,
      sessionId,
    );
    c.var.log.info(
      { keyId, sessionId, undone: body.undone.length, skipped: body.skipped.length },
      "agent session undone",
    );
    return c.json(body);
  });
