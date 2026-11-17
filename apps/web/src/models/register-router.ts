import type { router } from "../router.js";

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
