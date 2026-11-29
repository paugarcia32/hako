import type { InviteRecord, UserRecord } from "@hako/db";
import { ConflictError, notFound } from "../errors.js";
import { hashInviteToken, newInviteToken } from "./invite-token.js";
import type { InviteService } from "./models/invite-service.js";
import type { InviteServiceDeps } from "./models/invite-service-deps.js";
import type { InviteView } from "./models/invite-view.js";

export const inviteLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const listedInvites = 100;

function unusable(view: InviteView): ConflictError {
  return new ConflictError(
    view.status === "used" ? "invite_used" : "invite_expired",
    view.status === "used"
      ? "This invite was already used. Ask for a new one."
      : "This invite expired. Ask for a new one.",
  );
}

export function createInviteService(deps: InviteServiceDeps): InviteService {
  const { invites, users, now } = deps;

  function view(invite: InviteRecord): InviteView {
    if (invite.usedAt) return { ...invite, status: "used" };
    return { ...invite, status: invite.expiresAt <= now() ? "expired" : "pending" };
  }

  function check(token: string): InviteView {
    const invite = invites.findByTokenHash(hashInviteToken(token));
    if (!invite) throw notFound("invite", "");
    return view(invite);
  }

  function emailTaken(email: string): ConflictError {
    return new ConflictError("email_taken", "Another account already uses this email", { email });
  }

  return {
    create(createdBy, role) {
      const token = newInviteToken();
      const createdAt = now();
      const invite = {
        id: deps.newId(),
        role,
        createdAt,
        expiresAt: new Date(createdAt.getTime() + inviteLifetimeMs),
      };
      invites.insert({ ...invite, tokenHash: hashInviteToken(token), createdBy });
      return { invite: view(invite), token };
    },

    list() {
      return invites.list(listedInvites).map(view);
    },

    revoke(id) {
      if (!invites.deleteUnused(id)) throw notFound("invite", id);
    },

    check,

    async accept(token, { email, name, password }) {
      const invite = check(token);
      if (invite.status !== "pending") throw unusable(invite);
      const normalized = email.trim().toLowerCase();
      if (users.findByEmail(normalized)) throw emailTaken(normalized);
      const id = deps.newId();
      const accepted = invites.accept(
        hashInviteToken(token),
        {
          id,
          email: normalized,
          name: name.trim(),
          role: invite.role,
          passwordHash: await deps.hashPassword(password),
          createdAt: now(),
        },
        now(),
      );
      if (!accepted) throw unusable(check(token));
      deps.onUserCreated(id);
      const created: UserRecord | undefined = users.findById(id);
      if (!created) throw notFound("user", id);
      return created;
    },
  };
}
