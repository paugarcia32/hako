const titleLength = 80;

// "Shellie Hu on X: “portfolio in progress…”"
export function postTitle(text: string, author: string | undefined, site: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  const short = flat.length > titleLength ? `${flat.slice(0, titleLength - 1)}…` : flat;
  if (!author) return short;
  return short ? `${author} on ${site}: “${short}”` : `${author} on ${site}`;
}
