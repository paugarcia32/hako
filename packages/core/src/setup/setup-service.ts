import type { SetupService } from "./models/setup-service.js";
import type { SetupServiceDeps } from "./models/setup-service-deps.js";

export function createSetupService({ users }: SetupServiceDeps): SetupService {
  return {
    needsSetup() {
      return users.count() === 0;
    },
  };
}
