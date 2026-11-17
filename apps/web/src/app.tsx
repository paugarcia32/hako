import { HealthResponse } from "@hako/schemas";
import { useEffect, useState } from "react";
import type { HealthState } from "./models/health-state.js";

// TODO(sdk): call the API through packages/sdk once it exists.
async function fetchHealth(signal: AbortSignal): Promise<HealthResponse> {
  const res = await fetch("/api/health", { signal });
  if (!res.ok) throw new Error(`Server answered ${res.status}`);
  return HealthResponse.parse(await res.json());
}

export function App() {
  const [state, setState] = useState<HealthState>({ kind: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((health) => setState({ kind: "ok", health }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ kind: "error", message: err instanceof Error ? err.message : String(err) });
      });
    return () => controller.abort();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 text-stone-800 dark:bg-stone-900 dark:text-stone-100">
      <div className="text-center">
        <h1 className="font-semibold text-4xl tracking-tight">Hako</h1>
        <p className="mt-3 text-stone-500 dark:text-stone-400">
          {state.kind === "loading" && "Connecting to the server…"}
          {state.kind === "ok" && `Hako is running · v${state.health.version}`}
          {state.kind === "error" && `Cannot reach the server: ${state.message}`}
        </p>
      </div>
    </main>
  );
}
