export function fetchingAgainMessage(count: number): string {
  return `Fetching ${count} ${count === 1 ? "item" : "items"} again`;
}
