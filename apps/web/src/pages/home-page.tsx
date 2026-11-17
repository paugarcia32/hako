import { useEffect, useState } from "react";
import { errorMessage } from "../api/error-message.js";
import { fetchHealth } from "../api/health.js";
import type { HealthState } from "../models/health-state.js";

export function HomePage() {
  const [state, setState] = useState<HealthState>({ kind: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((health) => setState({ kind: "ok", health }))
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setState({ kind: "error", message: errorMessage(err) });
      });
    return () => controller.abort();
  }, []);

  return (
    <p className="text-stone-500 dark:text-stone-400">
      {state.kind === "loading" && "Connecting to the server…"}
      {state.kind === "ok" && `Hako is running · v${state.health.version}`}
      {state.kind === "error" && `Cannot reach the server: ${state.message}`}
    </p>
  );
}
