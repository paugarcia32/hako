import { describeDevice, formatIpAddress } from "@hako/core/account";
import { notFound, UnauthorizedError, ValidationError } from "@hako/core/errors";
import type { SessionSummary } from "@hako/schemas";
import type { Auth } from "../models/auth.js";
import type { SessionManager } from "../models/session-manager.js";

// Better Auth's own list-sessions endpoint returns the tokens and refuses sessions older than a
// day, so Hako reads them server-side and never lets a token leave this module.
export function createSessionManager(auth: Auth): SessionManager {
  async function sessionsOf(headers: Headers) {
    const current = await auth.api.getSession({ headers });
    if (!current) throw new UnauthorizedError("unauthenticated", "Sign in first");
    const { internalAdapter } = await auth.$context;
    const now = Date.now();
    const sessions = (await internalAdapter.listSessions(current.user.id)).filter(
      (session) => session.expiresAt.getTime() > now,
    );
    return { currentId: current.session.id, sessions, internalAdapter };
  }

  return {
    async list(headers) {
      const { currentId, sessions } = await sessionsOf(headers);
      const summaries = sessions.map(
        (session): SessionSummary => ({
          id: session.id,
          device: describeDevice(session.userAgent ?? undefined),
          ipAddress: formatIpAddress(session.ipAddress ?? undefined),
          createdAt: session.createdAt.toISOString(),
          lastActiveAt: session.updatedAt.toISOString(),
          current: session.id === currentId,
        }),
      );
      return summaries.sort(
        (a, b) =>
          Number(b.current) - Number(a.current) || b.lastActiveAt.localeCompare(a.lastActiveAt),
      );
    },

    async revoke(headers, id) {
      const { currentId, sessions, internalAdapter } = await sessionsOf(headers);
      const target = sessions.find((session) => session.id === id);
      if (!target) throw notFound("session", id);
      if (target.id === currentId) {
        throw new ValidationError(
          "cannot_revoke_current_session",
          "This is the session you are using; log out instead",
        );
      }
      await internalAdapter.deleteSession(target.token);
    },

    async revokeOthers(headers) {
      const { currentId, sessions } = await sessionsOf(headers);
      await auth.api.revokeOtherSessions({ headers });
      return sessions.filter((session) => session.id !== currentId).length;
    },
  };
}
