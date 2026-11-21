export type DayGroupKey = "today" | "yesterday" | "week" | "earlier";

export type DayGroup<T> = {
  key: DayGroupKey;
  label: string;
  items: T[];
};
