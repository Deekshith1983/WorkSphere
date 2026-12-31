import { format, isToday, isYesterday } from "date-fns";

/** SQLite CURRENT_TIMESTAMP strings ("YYYY-MM-DD HH:MM:SS") are UTC without "Z". */
export function parseAnnouncementDate(raw: string): Date {
  if (!raw) return new Date(NaN);
  const normalized = raw.includes("T") ? raw : raw.replace(" ", "T");
  const hasTz = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(normalized);
  return new Date(hasTz ? normalized : `${normalized}Z`);
}

export function formatAnnouncementTimestamp(raw: string): string {
  const date = parseAnnouncementDate(raw);
  if (Number.isNaN(date.getTime())) return raw;
  if (isToday(date)) return `Today, ${format(date, "hh:mm a")}`;
  if (isYesterday(date)) return `Yesterday, ${format(date, "hh:mm a")}`;
  return format(date, "d MMM, hh:mm a");
}
