import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useOverlays } from "../lib/app-context.js";

export function AddPage() {
  const overlays = useOverlays();
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void navigate({ to: "/", replace: true });
    overlays.openAddItem();
  }, [navigate, overlays]);

  return null;
}
