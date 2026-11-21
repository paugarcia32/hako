// The search of the current view, when there is one: the search page and a smart view.
export function exportViewQuery(
  pathname: string,
  searchText: string | undefined,
  smartViewQuery: string | undefined,
): string | undefined {
  const text = pathname.startsWith("/views/") ? smartViewQuery : searchText;
  const query = pathname === "/search" || pathname.startsWith("/views/") ? text?.trim() : undefined;
  return query || undefined;
}
