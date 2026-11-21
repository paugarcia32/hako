export type AgentRecord = {
  id: string;
  name: string;
  deleted: boolean;
  lastActivityAt?: Date;
  recentActions: number;
};
