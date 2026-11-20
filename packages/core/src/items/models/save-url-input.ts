export type SaveUrlInput = {
  url: string;
  projectId?: string;
  tags?: string[];
  // Used until extraction finds a better one (title source stays "default").
  title?: string;
  sourceFeedId?: string;
  // See `attachNote`: the user's note or a new agent note, depending on the actor.
  note?: string;
};
