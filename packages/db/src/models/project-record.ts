export type ProjectRecord = {
  id: string;
  name: string;
  description?: string;
  // Validated against the palette and icon list of `schemas` at the edges.
  color: string;
  icon: string;
  position: number;
  createdAt: Date;
  updatedAt: Date;
};
