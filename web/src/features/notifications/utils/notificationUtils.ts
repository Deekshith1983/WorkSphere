import { format, isToday, isYesterday } from "date-fns";

import type { AdminNotification } from "../types/notification.types";

/** SQLite CURRENT_TIMESTAMP strings ("YYYY-MM-DD HH:MM:SS") are UTC without "Z". */
export function parseNotificationDate(raw: string): Date {
  if (!raw) return new Date(NaN);
  const normalized = raw.includes("T") ? raw : raw.replace(" ", "T");
  const hasTz = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(normalized);
  return new Date(hasTz ? normalized : `${normalized}Z`);
}

export function formatNotificationTime(raw: string, nowMs = Date.now()): string {
  const date = parseNotificationDate(raw);
  if (Number.isNaN(date.getTime())) return raw;

  const diffSec = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24 && isToday(date)) return `${diffHr}h ago`;
  if (isYesterday(date)) return `Yesterday, ${format(date, "hh:mm a")}`;
  return format(date, "d MMM, hh:mm a");
}

export function getNotificationTypeMeta(type: string): {
  label: string;
  bg: string;
  color: string;
} {
  const t = type.toLowerCase();
  if (t.includes("issue")) {
    return { label: "Issue Reported", bg: "#fff7ed", color: "#c2410c" };
  }
  if (t.includes("rejection")) {
    return { label: "Rejection Request", bg: "#fef2f2", color: "#b91c1c" };
  }
  if (t.includes("submitted") || t.includes("submission")) {
    return { label: "Work Submitted", bg: "#f0fdfa", color: "#0f766e" };
  }
  if (t.includes("announcement")) {
    return { label: "Announcement", bg: "#eff6ff", color: "#1d4ed8" };
  }
  if (t.startsWith("task_")) {
    return { label: "Task Update", bg: "#f1f5f9", color: "#334155" };
  }
  return { label: "Notification", bg: "#f1f5f9", color: "#475569" };
}

export function getNotificationRoute(item: AdminNotification): string | null {
  const t = item.type.toLowerCase();
  if (t.includes("issue") && item.related_id) {
    return `/issues/${item.related_id}`;
  }
  if (
    (t.includes("rejection") ||
      t.includes("submitted") ||
      t.includes("submission")) &&
    item.related_id
  ) {
    return `/task-reviews/${item.related_id}`;
  }
  if (t.startsWith("task_") && item.related_id) {
    return `/tasks/${item.related_id}`;
  }
  if (t.includes("announcement") || item.announcement_id != null) {
    return "/announcements";
  }
  return null;
}
