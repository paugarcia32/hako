export type FoldState = "leaving" | "entering";

export type FoldingEntry<T> = {
  item: T;
  fold?: FoldState;
};
