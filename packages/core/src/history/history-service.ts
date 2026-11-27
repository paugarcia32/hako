import type { ActivityRecord, AgentOperationRecord, Repositories } from "@hako/db";
import { type OperationChange, type SkippedUndo, type TargetRef, targetKinds } from "@hako/schemas";
import { apiKeyIdOf, apiKeyRef, deletedKeyName } from "../activity/actor-ref.js";
import { activityActions } from "../activity/models/activity-action.js";
import { assertUser } from "../auth/assert-user.js";
import { decodeTimeIdCursor, encodeTimeIdCursor } from "../common/time-id-cursor.js";
import { AppError, notFound } from "../errors.js";
import { agentSessionGapMs } from "../settings/agent-session-gap.js";
import { createUndoService, rowsAreUndoable } from "../undo/undo-service.js";
import { describers } from "./describers.js";
import type { AgentOperationView } from "./models/agent-operation-view.js";
import type { AgentRecord } from "./models/agent-record.js";
import type { HistoryService } from "./models/history-service.js";
import type { HistoryServiceDeps } from "./models/history-service-deps.js";
import type { TargetKey } from "./models/target-key.js";
import type { PrefetchingTargetResolver, TargetResolver } from "./models/target-resolver.js";
import { operationKindOf } from "./operation-kind.js";
import { createTargetResolver } from "./resolve-targets.js";

const pageSize = 50;
const listedTargets = 3;
const dayMs = 24 * 60 * 60 * 1000;
const periodDays = { "1d": 1, "7d": 7, "30d": 30 } as const;
// Rows that name no single thing: the trash, a setting, the order of a list.
const unlistedTargets = new Set(["trash", "settings"]);

function targetKindOf(row: ActivityRecord): TargetRef["kind"] | undefined {
  return targetKinds.find((kind) => kind === row.targetKind);
}

// The name kept in the row for when its target is gone (deleted tags, views, feeds…).
function fallbackName(row: ActivityRecord): string | undefined {
  const { name, title } = row.data;
  if (typeof name === "string") return name;
  return typeof title === "string" ? title : undefined;
}

// Every distinct target an operation touched, in order, without looking any of them up: only
// the listed few are resolved, the rest are only counted.
function targetKeysOf(rows: ActivityRecord[]): TargetKey[] {
  const seen = new Map<string, TargetKey>();
  for (const row of rows) {
    const kind = targetKindOf(row);
    if (!kind || unlistedTargets.has(kind) || row.targetId === "order") continue;
    const key = `${kind}:${row.targetId}`;
    if (!seen.has(key)) seen.set(key, { kind, id: row.targetId, fallbackName: fallbackName(row) });
  }
  return [...seen.values()];
}

function describe(
  row: ActivityRecord,
  repos: Repositories,
  ref: TargetResolver,
): OperationChange[] {
  const action = activityActions.find((a) => a === row.action);
  const kind = targetKindOf(row);
  if (!action || !kind) return [];
  const target = ref(kind, row.targetId, fallbackName(row));
  return describers[action]({ row, repos, ref, target });
}

export function createHistoryService(deps: HistoryServiceDeps): HistoryService {
  const { store } = deps;
  const undo = createUndoService(deps);

  function agentsByKey(repos: Repositories): Map<string, AgentRecord> {
    const since = new Date(deps.now().getTime() - dayMs);
    const agents = new Map<string, AgentRecord>();
    for (const key of repos.apiKeys.list()) {
      agents.set(key.id, { id: key.id, name: key.name, deleted: false, recentActions: 0 });
    }
    for (const actor of repos.operations.listAgentActors(since)) {
      const id = apiKeyIdOf(actor.actor);
      if (id === undefined) continue;
      const live = agents.get(id);
      agents.set(id, {
        id,
        name: live?.name ?? actor.actorName ?? deletedKeyName,
        deleted: !live,
        lastActivityAt: actor.lastActivityAt,
        recentActions: actor.recentCount,
      });
    }
    return agents;
  }

  function findAgent(repos: Repositories, keyId: string): AgentRecord {
    const agent = agentsByKey(repos).get(keyId);
    if (!agent) throw notFound("api_key", keyId);
    return agent;
  }

  function withTargets(
    repos: Repositories,
    operations: AgentOperationRecord[],
    ref: PrefetchingTargetResolver,
  ): AgentOperationView[] {
    const rowsByOperation = new Map<string, ActivityRecord[]>();
    for (const row of repos.activity.listForOperations(operations.map((op) => op.id))) {
      const list = rowsByOperation.get(row.operationId);
      if (list) list.push(row);
      else rowsByOperation.set(row.operationId, [row]);
    }
    const pages = operations.map((operation) => {
      const rows = rowsByOperation.get(operation.id) ?? [];
      const keys = targetKeysOf(rows);
      return { operation, rows, keys, listed: keys.slice(0, listedTargets) };
    });
    ref.prefetchItems(
      pages.flatMap((page) => page.listed.filter((k) => k.kind === "item").map((k) => k.id)),
    );
    return pages.map(({ operation, rows, keys, listed }) => ({
      ...operation,
      kind: operationKindOf(rows),
      targets: listed.map((k) => ref(k.kind, k.id, k.fallbackName)),
      targetCount: keys.length,
    }));
  }

  return {
    listAgents(actor) {
      assertUser(actor);
      return [...agentsByKey(store).values()].sort(
        (a, b) => (b.lastActivityAt?.getTime() ?? 0) - (a.lastActivityAt?.getTime() ?? 0),
      );
    },

    listOperations(actor, keyId, cursor) {
      assertUser(actor);
      return store.transaction((repos) => {
        const agent = findAgent(repos, keyId);
        const page = repos.operations.listAgentPage({
          actor: apiKeyRef(keyId),
          gapMs: agentSessionGapMs(repos),
          limit: pageSize,
          ...(cursor && { after: decodeTimeIdCursor(cursor) }),
        });
        const operations = withTargets(repos, page.operations, createTargetResolver(repos));
        return page.next
          ? { agent, operations, nextCursor: encodeTimeIdCursor(page.next) }
          : { agent, operations };
      });
    },

    listFeed(actor, { agentId, period, cursor }) {
      assertUser(actor);
      return store.transaction((repos) => {
        const agents = agentsByKey(repos);
        if (agentId !== undefined && !agents.has(agentId)) throw notFound("api_key", agentId);
        const page = repos.operations.listAgentFeed({
          ...(agentId !== undefined && { actor: apiKeyRef(agentId) }),
          ...(period !== "all" && {
            since: new Date(deps.now().getTime() - periodDays[period] * dayMs),
          }),
          gapMs: agentSessionGapMs(repos),
          limit: pageSize,
          ...(cursor && { after: decodeTimeIdCursor(cursor) }),
        });
        const operations = withTargets(repos, page.operations, createTargetResolver(repos)).flatMap(
          (operation) => {
            const id = apiKeyIdOf(operation.actor);
            const agent = id === undefined ? undefined : agents.get(id);
            return agent ? [{ ...operation, agent }] : [];
          },
        );
        return page.next
          ? { operations, nextCursor: encodeTimeIdCursor(page.next) }
          : { operations };
      });
    },

    getOperation(actor, operationId) {
      assertUser(actor);
      return store.transaction((repos) => {
        const operation = repos.operations.findAgentOperation(
          operationId,
          agentSessionGapMs(repos),
        );
        const keyId = operation && apiKeyIdOf(operation.actor);
        if (!operation || keyId === undefined) throw notFound("operation", operationId);
        const ref = createTargetResolver(repos);
        const rows = repos.activity.listForOperation(operation.id);
        const [view] = withTargets(repos, [operation], ref);
        if (!view) throw notFound("operation", operationId);
        const { olderId, newerId } = repos.operations.findNeighbours(operation);
        const undoBlockedReason = operation.undoneAt
          ? "already_undone"
          : rowsAreUndoable(rows)
            ? undefined
            : "not_undoable";
        return {
          agent: findAgent(repos, keyId),
          operation: view,
          changes: rows.flatMap((row) => describe(row, repos, ref)),
          ...(olderId && { olderId }),
          ...(newerId && { newerId }),
          ...(undoBlockedReason && { undoBlockedReason }),
        };
      });
    },

    undoSession(actor, keyId, sessionId) {
      assertUser(actor);
      const session = store.operations.listSession(
        apiKeyRef(keyId),
        sessionId,
        agentSessionGapMs(store),
      );
      if (session.length === 0) throw notFound("operation", sessionId);
      const undone: string[] = [];
      const skipped: SkippedUndo[] = [];
      for (const operation of session) {
        if (operation.undoneAt) continue;
        try {
          undo.undo(actor, operation.id);
          undone.push(operation.id);
        } catch (error) {
          // One change that can't be undone leaves the rest of the session to undo.
          if (!(error instanceof AppError)) throw error;
          skipped.push({
            id: operation.id,
            label: operation.label,
            code: error.code,
            message: error.message,
          });
        }
      }
      return { undone, skipped };
    },
  };
}
