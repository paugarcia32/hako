import { ValidationError } from "@hako/core/errors";
import { ChangeEmailInput, maxPasswordLength, minPasswordLength, Password } from "@hako/schemas";
import type { AccountAdmin } from "../models/account-admin.js";
import type { AccountAdminDeps } from "../models/account-admin-deps.js";

const Email = ChangeEmailInput.shape.newEmail;

export function createAccountAdmin({ auth, users }: AccountAdminDeps): AccountAdmin {
  function requireOwner() {
    const owner = users.findOwner();
    if (!owner) {
      throw new ValidationError(
        "no_account",
        "No account yet. Open Hako in the browser to create it.",
      );
    }
    return owner;
  }

  return {
    owner: () => users.findOwner(),
    requireOwner,

    async resetPassword(password) {
      const owner = requireOwner();
      const parsed = Password.safeParse(password);
      if (!parsed.success) {
        throw new ValidationError(
          "invalid_password",
          `The password needs ${minPasswordLength} to ${maxPasswordLength} characters.`,
          parsed.error.issues,
        );
      }
      const { password: hasher, internalAdapter } = await auth.$context;
      await internalAdapter.updatePassword(owner.id, await hasher.hash(parsed.data));
      await internalAdapter.deleteUserSessions(owner.id);
      return owner;
    },

    async changeEmail(email) {
      const owner = requireOwner();
      const parsed = Email.safeParse(email.trim());
      if (!parsed.success) {
        throw new ValidationError(
          "invalid_email",
          "That is not a valid email.",
          parsed.error.issues,
        );
      }
      const newEmail = parsed.data.toLowerCase();
      const { internalAdapter } = await auth.$context;
      await internalAdapter.updateUser(owner.id, { email: newEmail });
      return { ...owner, email: newEmail };
    },
  };
}
