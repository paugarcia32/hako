export type SaveUrlInput = {
  url: string;
  projectId?: string;
  tags?: string[];
  // Used until extraction finds a better one (title source stays "default").
  title?: string;
  sourceFeedId?: string;
  note?: string;
};
