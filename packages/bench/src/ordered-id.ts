// Shaped like the app's UUID v7 ids: they sort by creation time.
export function orderedId(at: Date, sequence: number): string {
  const time = at.getTime().toString(16).padStart(12, "0");
  const seq = sequence.toString(16).padStart(15, "0");
  return `${time.slice(0, 8)}-${time.slice(8, 12)}-7${seq.slice(0, 3)}-8${seq.slice(3, 6)}-${seq.slice(6, 15).padStart(12, "0")}`;
}
