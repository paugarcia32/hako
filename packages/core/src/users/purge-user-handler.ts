import type { JobHandler } from "@hako/jobs";
import { PurgeUserPayload } from "@hako/schemas";
import type { PurgeUserHandlerDeps } from "./models/purge-user-handler-deps.js";

const batchSize = 500;

// Yields between batches, so other requests get the database between them.
const nextTick = () => new Promise((resolve) => setImmediate(resolve));

// Each batch is its own transaction: one transaction over a large library would hold the write lock for long.
export function createPurgeUserHandler({
  userId,
  users,
}: PurgeUserHandlerDeps): JobHandler<PurgeUserPayload> {
  return {
    payload: PurgeUserPayload,
    visibility: "internal",

    async run(_payload, { log, progress }) {
      let items = 0;
      for (let purged = batchSize; purged === batchSize; await nextTick()) {
        purged = users.purgeItems(userId, batchSize);
        items += purged;
        progress({ step: "deleting_items", done: items });
      }
      for (let purged = batchSize; purged === batchSize; await nextTick()) {
        purged = users.purgeActivity(userId, batchSize);
      }
      users.purgeUser(userId);
      log.info({ userId, items }, "user and library deleted");
    },
  };
}
