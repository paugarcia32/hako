import { and, asc, count, desc, eq, gt, max, or, type SQL, sql } from "drizzle-orm";
import { apiKeyRefPrefix } from "../models/actor-ref-prefix.js";
import type { AgentFeedQuery } from "../models/agent-feed-query.js";
import type { AgentOperationPage } from "../models/agent-operation-page.js";
import type { AgentOperationRecord } from "../models/agent-operation-record.js";
import type { AgentOperationRow } from "../models/agent-operation-row.js";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import type { OperationRecord } from "../models/operation-record.js";
import type { OperationsRepository } from "../models/operations-repository.js";
import { isApiKeyRef } from "../schema/actor-ref-check.js";
import { operations } from "../schema/items.js";
import { ownedBy, ownerOf, withOwner } from "./library-scope.js";
import { olderThan } from "./older-than.js";

function toRecord({
  userId: _owner,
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

function sessionIdsOf(gapMs: number, owned: SQL | undefined): SQL {
  return sql`SELECT id, first_value(id) OVER (PARTITION BY user_id, actor, session_no ORDER BY created_at, id) AS session_id
    FROM (
      SELECT id, user_id, actor, created_at,
        sum(starts) OVER (PARTITION BY user_id, actor ORDER BY created_at, id ROWS UNBOUNDED PRECEDING) AS session_no
      FROM (
        SELECT id, user_id, actor, created_at, CASE
            WHEN created_at - lag(created_at) OVER (PARTITION BY user_id, actor ORDER BY created_at, id) <= ${gapMs} THEN 0
            ELSE 1
          END AS starts
        FROM operations WHERE ${owned ?? sql`1`}
      )
    )`;
}

export function createOperationsRepository(
  db: DbExecutor,
  scope: LibraryScope,
): OperationsRepository {
  const owned = ownedBy(scope, operations.userId);
  const byId = (id: string) => withOwner(eq(operations.id, id), scope, operations.userId);

  function findById(id: string): OperationRecord | undefined {
    const row = db.select().from(operations).where(byId(id)).get();
    return row && toRecord(row);
  }

  function agentRows(where: SQL, limit?: number) {
    const limitClause = limit === undefined ? sql`` : sql` LIMIT ${limit}`;
    return db
      .all<AgentOperationRow>(
        sql`WITH page AS MATERIALIZED (
            SELECT * FROM operations WHERE ${where}
            ORDER BY created_at DESC, id DESC${limitClause}
          ),
          sessions AS MATERIALIZED (
            SELECT session_id, min(created_at) AS started_at, max(created_at) AS ended_at, count(*) AS size
            FROM operations WHERE session_id IN (SELECT session_id FROM page)
            GROUP BY session_id
          )
          SELECT page.id, page.actor, page.actor_name AS actorName, page.label,
            page.undoes_operation_id AS undoesOperationId, page.undone_at AS undoneAt,
            page.created_at AS createdAt, page.session_id AS sessionId,
            sessions.started_at AS sessionStartedAt, sessions.ended_at AS sessionEndedAt,
            sessions.size AS sessionSize,
            (SELECT count(*) FROM operations AS o WHERE o.session_id = page.session_id
              AND (o.created_at, o.id) <= (page.created_at, page.id)) AS sessionPosition
          FROM page JOIN sessions ON sessions.session_id = page.session_id
          ORDER BY page.created_at DESC, page.id DESC`,
      )
      .map(toAgentRecord);
  }

  function feed({ actor, since, after, limit }: AgentFeedQuery): AgentOperationPage {
    const where = and(
      owned,
      actor ? eq(operations.actor, actor) : isApiKeyRef(operations.actor),
      olderThan(operations.createdAt, operations.id, after),
      since ? sql`${operations.createdAt} >= ${since.getTime()}` : undefined,
    );
    const rows = agentRows(where ?? sql`1`, limit + 1);
    const page = rows.slice(0, limit);
    const last = page.at(-1);
    return rows.length > limit && last
      ? { operations: page, next: { at: last.createdAt, id: last.id } }
      : { operations: page };
  }

  return {
    insert(operation, sessionGapMs) {
      const latest = db
        .select({ sessionId: operations.sessionId, createdAt: operations.createdAt })
        .from(operations)
        .where(and(owned, eq(operations.actor, operation.actor)))
        .orderBy(desc(operations.createdAt), desc(operations.id))
        .limit(1)
        .get();
      const joins =
        latest && operation.createdAt.getTime() - latest.createdAt.getTime() <= sessionGapMs;
      db.insert(operations)
        .values({
          ...operation,
          userId: ownerOf(scope),
          sessionId: joins ? latest.sessionId : operation.id,
        })
        .run();
    },

    recomputeSessions(sessionGapMs) {
      db.run(sql`UPDATE operations SET session_id = s.session_id
        FROM (${sessionIdsOf(sessionGapMs, owned)}) AS s
        WHERE operations.id = s.id AND operations.session_id <> s.session_id`);
    },

    findById,

    setLabel(id, label) {
      db.update(operations).set({ label }).where(byId(id)).run();
    },

    markUndone(id, at) {
      db.update(operations).set({ undoneAt: at }).where(byId(id)).run();
    },

    delete(id) {
      db.delete(operations).where(byId(id)).run();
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
            WHERE latest.user_id = "operations"."user_id" AND latest.actor = "operations"."actor"
              AND latest.actor_name IS NOT NULL
            ORDER BY latest.created_at DESC LIMIT 1
          )`,
        })
        .from(operations)
        .where(and(owned, isApiKeyRef(operations.actor)))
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

    findAgentOperation(id) {
      const operation = findById(id);
      if (!operation?.actor.startsWith(apiKeyRefPrefix)) return undefined;
      return agentRows(byId(id))[0];
    },

    listSession(actor, sessionId) {
      return agentRows(
        sql`${and(owned, eq(operations.actor, actor), eq(operations.sessionId, sessionId))}`,
      );
    },

    findNeighbours({ actor, createdAt, id }) {
      const older = db
        .select({ id: operations.id })
        .from(operations)
        .where(
          and(
            owned,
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
            owned,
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
