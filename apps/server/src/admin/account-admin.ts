import { ConflictError, ValidationError } from "@hako/core/errors";
import { ChangeEmailInput, maxPasswordLength, minPasswordLength, Password } from "@hako/schemas";
import type { AccountAdmin } from "../models/account-admin.js";
import type { AccountAdminDeps } from "../models/account-admin-deps.js";

const Email = ChangeEmailInput.shape.newEmail;

export function createAccountAdmin({ auth, users }: AccountAdminDeps): AccountAdmin {
  return {
    listUsers: () => users.list(),

    resolve(email) {
      if (email !== undefined) return users.findByEmail(email.trim());
      const all = users.list();
      const [only] = all;
      if (!only) {
        throw new ValidationError(
          "no_account",
          "No account yet. Open Hako in the browser to create it.",
        );
      }
      if (all.length > 1) {
        throw new ValidationError("usage", "Hako has several users: name one by their email.");
      }
      return only;
    },

    async resetPassword(user, password) {
      const parsed = Password.safeParse(password);
      if (!parsed.success) {
        throw new ValidationError(
          "invalid_password",
          `The password needs ${minPasswordLength} to ${maxPasswordLength} characters.`,
          parsed.error.issues,
        );
      }
      await users.resetPassword(user.id, parsed.data);
    },

    setRole: (user, role) => users.setRole(user.id, role),

    async changeEmail(user, email) {
      const parsed = Email.safeParse(email.trim());
      if (!parsed.success) {
        throw new ValidationError(
          "invalid_email",
          "That is not a valid email.",
          parsed.error.issues,
        );
      }
      const newEmail = parsed.data.toLowerCase();
      const taken = users.list().find((other) => other.email === newEmail && other.id !== user.id);
      if (taken) {
        throw new ConflictError("email_taken", "Another account already uses this email", {
          email: newEmail,
        });
      }
      const { internalAdapter } = await auth.$context;
      await internalAdapter.updateUser(user.id, { email: newEmail });
      return users.get(user.id);
    },
  };
}
