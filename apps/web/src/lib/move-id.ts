export function moveId(ids: string[], id: string, to: number): string[] {
  const from = ids.indexOf(id);
  if (from === -1 || to < 0 || to >= ids.length) return ids;
  const next = ids.filter((other) => other !== id);
  next.splice(to, 0, id);
  return next;
}
