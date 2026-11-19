export function quoteFilterValue(value: string): string {
  return /[\s",]/u.test(value) ? `"${value.replaceAll('"', "")}"` : value;
}
