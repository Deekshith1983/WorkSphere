import { colors } from "../theme";

export type TaskFilterKey =
  | "all"
  | "assigned"
  | "accepted"
  | "in_progress"
  | "submitted"
  | "approved"
  | "overdue";

export type TaskGroupKey = "Overdue" | "Today" | "Later" | "Completed";

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getTaskAccentColor(status: string, isOverdue: boolean): string {
  if (isOverdue && status !== "submitted" && status !== "approved") {
    return colors.danger;
  }
  switch (status) {
    case "in_progress":
      return colors.info;
    case "accepted":
      return colors.teal;
    case "submitted":
      return colors.warning;
    case "approved":
    case "completed":
    case "resolved":
      return colors.success;
    case "rejected":
      return colors.danger;
    default:
      return colors.teal;
  }
}

export function getTaskGroup(
  dueAt: string | null | undefined,
  status: string,
  isOverdue: boolean
): TaskGroupKey {
  if (status === "approved" || status === "completed" || status === "resolved" || status === "closed") {
    return "Completed";
  }
  if (isOverdue && status !== "submitted") {
    return "Overdue";
  }
  if (!dueAt) return "Later";
  const due = new Date(dueAt);
  if (Number.isNaN(due.getTime())) return "Later";
  const now = new Date();
  const isToday =
    due.getFullYear() === now.getFullYear() &&
    due.getMonth() === now.getMonth() &&
    due.getDate() === now.getDate();
  return isToday ? "Today" : "Later";
}

export function getTaskStepCount(status: string): number {
  switch (status) {
    case "accepted":
      return 1;
    case "in_progress":
      return 2;
    case "submitted":
      return 3;
    case "approved":
    case "completed":
      return 4;
    default:
      return 0;
  }
}

export function getUpdateEventLabel(status: string): string {
  switch (status) {
    case "assigned":
      return "Task assigned";
    case "reassigned":
      return "Task reassigned";
    case "accepted":
      return "Task accepted";
    case "in_progress":
      return "Work update";
    case "submitted":
      return "Work submitted";
    case "approved":
      return "Work approved";
    case "rejected":
      return "Task rejected";
    case "rejection_requested":
      return "Rejection requested";
    case "rejection_approved":
      return "Rejection approved";
    case "rejection_denied":
      return "Rejection denied";
    default:
      return status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  }
}

export function getDisplayTaskStatus(
  status: string,
  rejectionStatus?: "none" | "pending" | "approved" | "denied",
  isOverdue = false
): {
  status:
    | "assigned"
    | "accepted"
    | "in_progress"
    | "rejection_review"
    | "in_review"
    | "completed"
    | "rejected";
  label: string;
  isOverdue: boolean;
} {
  const showOverdue =
    Boolean(isOverdue) && status !== "submitted" && status !== "approved";

  if (rejectionStatus === "pending") {
    return {
      status: "rejection_review",
      label: "Rejection Review",
      isOverdue: showOverdue,
    };
  }
  switch (status) {
    case "assigned":
      return { status: "assigned", label: "Assigned", isOverdue: showOverdue };
    case "accepted":
      return { status: "accepted", label: "Accepted", isOverdue: showOverdue };
    case "in_progress":
      return {
        status: "in_progress",
        label: "In Progress",
        isOverdue: showOverdue,
      };
    case "submitted":
      return { status: "in_review", label: "In Review", isOverdue: false };
    case "approved":
    case "completed":
      return { status: "completed", label: "Completed", isOverdue: false };
    case "rejected":
      return { status: "rejected", label: "Rejected", isOverdue: false };
    default:
      return { status: "assigned", label: status, isOverdue: showOverdue };
  }
}

export function hasCoordinates(
  latitude?: number | null,
  longitude?: number | null
): boolean {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude)
  );
}
