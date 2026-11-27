import { and, asc, count, desc, eq, gt, max, or, type SQL, sql } from "drizzle-orm";
import { apiKeyRefPrefix } from "../models/actor-ref-prefix.js";
import type { AgentFeedQuery } from "../models/agent-feed-query.js";
import type { AgentOperationPage } from "../models/agent-operation-page.js";
import type { AgentOperationRecord } from "../models/agent-operation-record.js";
import type { AgentOperationRow } from "../models/agent-operation-row.js";
import type { DbExecutor } from "../models/db-executor.js";
import type { OperationRecord } from "../models/operation-record.js";
import type { OperationsRepository } from "../models/operations-repository.js";
import { isApiKeyRef } from "../schema/actor-ref-check.js";
import { operations } from "../schema/items.js";
import { olderThan } from "./older-than.js";

function toRecord({
  actorName,
  undoesOperationId,
  undoneAt,
  ...row
}: typeof operations.$inferSelect): OperationRecord {
  const record: OperationRecord = row;
  if (actorName !== null) record.actorName = actorName;
  if (undoesOperationId !== null) record.undoesOperationId = undoesOperationId;
  if (undoneAt !== null) record.undoneAt = undoneAt;
  return record;
}

function toAgentRecord(row: AgentOperationRow): AgentOperationRecord {
  const record: AgentOperationRecord = {
    id: row.id,
    actor: row.actor,
    label: row.label,
    createdAt: new Date(row.createdAt),
    session: {
      id: row.sessionId,
      startedAt: new Date(row.sessionStartedAt),
      endedAt: new Date(row.sessionEndedAt),
      size: row.sessionSize,
      position: row.sessionPosition,
    },
  };
  if (row.actorName !== null) record.actorName = row.actorName;
  if (row.undoesOperationId !== null) record.undoesOperationId = row.undoesOperationId;
  if (row.undoneAt !== null) record.undoneAt = new Date(row.undoneAt);
  return record;
}

// An operation starts a session when the actor's previous one is more than the gap older. A session
// is named after its first operation, so its id stays the same while newer operations come in.
function sessionsOf(actors: SQL, gapMs: number): SQL {
  return sql`WITH
    marked AS (
      SELECT *, CASE
          WHEN created_at - lag(created_at) OVER (PARTITION BY actor ORDER BY created_at, id) <= ${gapMs} THEN 0
          ELSE 1
        END AS starts
      FROM operations WHERE ${actors}
    ),
    numbered AS (
      SELECT *, sum(starts) OVER (PARTITION BY actor ORDER BY created_at, id ROWS UNBOUNDED PRECEDING) AS session_no
      FROM marked
    ),
    sessions AS (
      SELECT id, actor, actor_name AS actorName, label, undoes_operation_id AS undoesOperationId, undone_at AS undoneAt,
        created_at AS createdAt,
        first_value(id) OVER ordered_session AS sessionId,
        min(created_at) OVER whole_session AS sessionStartedAt,
        max(created_at) OVER whole_session AS sessionEndedAt,
        count(*) OVER whole_session AS sessionSize,
        row_number() OVER ordered_session AS sessionPosition
      FROM numbered
      WINDOW ordered_session AS (PARTITION BY actor, session_no ORDER BY created_at, id),
        whole_session AS (PARTITION BY actor, session_no)
    )`;
}

export function createOperationsRepository(db: DbExecutor): OperationsRepository {
  function findById(id: string): OperationRecord | undefined {
    const row = db.select().from(operations).where(eq(operations.id, id)).get();
    return row && toRecord(row);
  }

  function agentRows(actors: SQL, gapMs: number, where: SQL, limit?: number) {
    const limitClause = limit === undefined ? sql`` : sql` LIMIT ${limit}`;
    return db
      .all<AgentOperationRow>(
        sql`${sessionsOf(actors, gapMs)}
          SELECT * FROM sessions WHERE ${where}
          ORDER BY createdAt DESC, id DESC${limitClause}`,
      )
      .map(toAgentRecord);
  }

  function feed({ actor, since, gapMs, after, limit }: AgentFeedQuery): AgentOperationPage {
    const conditions = [
      after
        ? sql`(createdAt < ${after.at.getTime()} OR (createdAt = ${after.at.getTime()} AND id < ${after.id}))`
        : sql`1`,
      since ? sql`createdAt >= ${since.getTime()}` : sql`1`,
    ];
    const actors = actor ? sql`actor = ${actor}` : isApiKeyRef(sql`actor`);
    const rows = agentRows(actors, gapMs, sql.join(conditions, sql` AND `), limit + 1);
    const page = rows.slice(0, limit);
    const last = page.at(-1);
    return rows.length > limit && last
      ? { operations: page, next: { at: last.createdAt, id: last.id } }
      : { operations: page };
  }

  return {
    insert(operation) {
      db.insert(operations).values(operation).run();
    },

    findById,

    setLabel(id, label) {
      db.update(operations).set({ label }).where(eq(operations.id, id)).run();
    },

    markUndone(id, at) {
      db.update(operations).set({ undoneAt: at }).where(eq(operations.id, id)).run();
    },

    delete(id) {
      db.delete(operations).where(eq(operations.id, id)).run();
    },

    listAgentActors(since) {
      const rows = db
        .select({
          actor: operations.actor,
          lastActivityAt: max(operations.createdAt),
          recentCount: count(
            sql`CASE WHEN ${operations.createdAt} >= ${since.getTime()} THEN 1 END`,
          ),
          // Spelled out: drizzle leaves `${operations.actor}` unqualified, which would mean `latest`.
          actorName: sql<string | null>`(
            SELECT latest.actor_name FROM operations AS latest
            WHERE latest.actor = "operations"."actor" AND latest.actor_name IS NOT NULL
            ORDER BY latest.created_at DESC LIMIT 1
          )`,
        })
        .from(operations)
        .where(isApiKeyRef(operations.actor))
        .groupBy(operations.actor)
        .all();
      return rows.flatMap(({ actor, lastActivityAt, recentCount, actorName }) => {
        if (!lastActivityAt) return [];
        const record = { actor, lastActivityAt, recentCount };
        return [actorName === null ? record : { ...record, actorName }];
      });
    },

    listAgentPage: feed,

    listAgentFeed: feed,

    findAgentOperation(id, gapMs) {
      const operation = findById(id);
      if (!operation?.actor.startsWith(apiKeyRefPrefix)) return undefined;
      return agentRows(sql`actor = ${operation.actor}`, gapMs, sql`id = ${id}`)[0];
    },

    listSession(actor, sessionId, gapMs) {
      return agentRows(sql`actor = ${actor}`, gapMs, sql`sessionId = ${sessionId}`);
    },

    findNeighbours({ actor, createdAt, id }) {
      const older = db
        .select({ id: operations.id })
        .from(operations)
        .where(
          and(
            eq(operations.actor, actor),
            olderThan(operations.createdAt, operations.id, { at: createdAt, id }),
          ),
        )
        .orderBy(desc(operations.createdAt), desc(operations.id))
        .limit(1)
        .get();
      const newer = db
        .select({ id: operations.id })
        .from(operations)
        .where(
          and(
            eq(operations.actor, actor),
            or(
              gt(operations.createdAt, createdAt),
              and(eq(operations.createdAt, createdAt), gt(operations.id, id)),
            ),
          ),
        )
        .orderBy(asc(operations.createdAt), asc(operations.id))
        .limit(1)
        .get();
      return { ...(older && { olderId: older.id }), ...(newer && { newerId: newer.id }) };
    },
  };
}
