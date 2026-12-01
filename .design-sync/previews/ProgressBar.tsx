import { ProgressBar } from "@hako/ui";

export const Export = () => (
  <div style={{ maxWidth: 360, display: "flex", flexDirection: "column", gap: 8 }}>
    <span className="text-sm text-secondary">hako-export-2026-12-01.zip</span>
    <ProgressBar value={0.42} label="Export progress of hako-export-2026-12-01.zip" />
    <span className="text-xs text-tertiary">Exporting · 540 of 1,284 items</span>
  </div>
);

export const Steps = () => (
  <div style={{ maxWidth: 360, display: "flex", flexDirection: "column", gap: 12 }}>
    <ProgressBar value={0.1} label="Upload progress, just started" />
    <ProgressBar value={0.6} label="Upload progress, halfway" />
    <ProgressBar value={1} label="Upload complete" />
  </div>
);
