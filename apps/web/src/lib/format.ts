const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const monthDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

const minute = 60_000;
const hour = 60 * minute;

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatRowDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const elapsed = now.getTime() - date.getTime();
  if (elapsed < minute) return "now";
  if (elapsed < hour) return `${Math.floor(elapsed / minute)}m`;
  if (elapsed < 24 * hour && date.getDate() === now.getDate()) {
    return `${Math.floor(elapsed / hour)}h`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  if (date.getFullYear() === now.getFullYear()) return monthDay.format(date);
  return dateFormat.format(date);
}

const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });

// "Today 18:24", "Yesterday 18:24", "Nov 12 18:24".
export function formatDateTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  let day = monthDay.format(date);
  if (date.toDateString() === now.toDateString()) day = "Today";
  else if (date.toDateString() === yesterday.toDateString()) day = "Yesterday";
  return `${day} ${timeFormat.format(date)}`;
}

// File items have no URL: their source is the file's name and kind (see `fileDetails`).
export function domainOf(url: string | undefined): string {
  if (!url) return "";
  return URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : url;
}

const byteUnits = ["KB", "MB", "GB"];

// "512 B", "1.4 MB": one decimal under 10, none above.
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < byteUnits.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const text = value < 10 ? value.toFixed(1) : Math.round(value).toString();
  return `${text.replace(/\.0$/, "")} ${byteUnits[unit]}`;
}

const countFormat = new Intl.NumberFormat("en-US");

// "1,284".
export function formatCount(count: number): string {
  return countFormat.format(count);
}

// "1 item", "1,284 items".
export function formatItemCount(count: number): string {
  return `${formatCount(count)} ${count === 1 ? "item" : "items"}`;
}

// Video length the way players show it: "38:12", "1:02:03".
export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  if (hours === 0) return `${minutes}:${seconds}`;
  return `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`;
}

const monthYear = new Intl.DateTimeFormat(undefined, { month: "short", year: "numeric" });

// "Apr 2019".
export function formatMonthYear(iso: string): string {
  return monthYear.format(new Date(iso));
}

// "today, 11:36", "yesterday, 11:36", "Nov 12, 11:36".
export function formatSavedAt(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  let day = monthDay.format(date);
  if (date.toDateString() === now.toDateString()) day = "today";
  else if (date.toDateString() === yesterday.toDateString()) day = "yesterday";
  return `${day}, ${timeFormat.format(date)}`;
}

// "Sep 2", or "Sep 2, 2025" when it is not this year.
export function formatShortDate(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  return date.getFullYear() === now.getFullYear() ? monthDay.format(date) : dateFormat.format(date);
}

// "6s", "41 min", "2 h 5 min" for a span of milliseconds.
export function formatElapsed(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 1) return "under 1s";
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}
