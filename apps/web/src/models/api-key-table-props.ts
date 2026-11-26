import type { ApiKeySummary } from "@hako/schemas";

export type ApiKeyTableProps = {
  label: string;
  keys: ApiKeySummary[];
  revoked?: boolean;
  recentActions: Map<string, number>;
  onCanDeleteChange?(key: ApiKeySummary, canDelete: boolean): void;
  onRevoke?(key: ApiKeySummary): void;
};
