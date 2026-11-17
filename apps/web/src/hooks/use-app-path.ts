import { useCallback, useEffect, useState } from "react";
import { type AppPath, appPaths } from "../models/app-path.js";

function currentPath(): AppPath {
  return appPaths.find((p) => p === window.location.pathname) ?? "/";
}

// TODO(router): replace with a real router once the app has more than a couple of pages.
export function useAppPath() {
  const [path, setPath] = useState<AppPath>(currentPath);

  useEffect(() => {
    const onPopState = () => setPath(currentPath());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((next: AppPath) => {
    window.history.pushState(undefined, "", next);
    setPath(next);
  }, []);

  return { path, navigate };
}
