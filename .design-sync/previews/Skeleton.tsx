import { Skeleton } from "@hako/ui";

export const Rows = () => (
  <div style={{ maxWidth: 560 }}>
    <Skeleton variant="row" count={3} />
  </div>
);

export const Card = () => (
  <div style={{ display: "flex", gap: 16 }}>
    <div style={{ width: 248 }}>
      <Skeleton variant="card" />
    </div>
    <div style={{ width: 248 }}>
      <Skeleton variant="card" media={false} lines={2} />
    </div>
  </div>
);

export const Text = () => (
  <div style={{ maxWidth: 480 }}>
    <Skeleton variant="text" lines={4} />
  </div>
);
