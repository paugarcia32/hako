export type LeavingItem<T> = {
  item: T;
  // The item it followed, so it folds in its old place.
  after: string | undefined;
  index: number;
};
