import styles from "./Badge.module.css";

export type BadgeTone =
  | "neutral"
  | "info"
  | "accent"
  | "success"
  | "warning"
  | "error";

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
}

export function Badge({ label, tone = "neutral", dot = false }: BadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      {dot && <span className={styles.dot} aria-hidden="true" />}
      {label}
    </span>
  );
}

export type TaskStatus =
  | "assigned"
  | "accepted"
  | "in_progress"
  | "submitted"
  | "approved";

export type IssueStatus =
  | "reported"
  | "assigned"
  | "in_progress"
  | "completed";

export type AttendanceStatus =
  | "present"
  | "incomplete"
  | "absent"
  | "upcoming";

export type WorkSphereStatus = TaskStatus | IssueStatus | AttendanceStatus;

const STATUS_META: Record<WorkSphereStatus, { label: string; tone: BadgeTone }> = {
  assigned: { label: "Assigned", tone: "info" },
  accepted: { label: "Accepted", tone: "accent" },
  in_progress: { label: "In Progress", tone: "warning" },
  submitted: { label: "Submitted", tone: "info" },
  approved: { label: "Approved", tone: "success" },
  reported: { label: "Reported", tone: "warning" },
  completed: { label: "Completed", tone: "success" },
  present: { label: "Present", tone: "success" },
  incomplete: { label: "Incomplete", tone: "warning" },
  absent: { label: "Absent", tone: "error" },
  upcoming: { label: "Upcoming", tone: "neutral" },
};

export interface StatusBadgeProps {
  status: WorkSphereStatus;
  labelOverride?: string;
}

export function StatusBadge({ status, labelOverride }: StatusBadgeProps) {
  const meta = STATUS_META[status] ?? { label: status, tone: "neutral" as BadgeTone };
  return <Badge label={labelOverride ?? meta.label} tone={meta.tone} dot />;
}

/**
 * Overdue is strictly a derived condition alongside the task's real status,
 * never a replacement stored status.
 */
export function DerivedOverdueBadge() {
  return <Badge label="Overdue" tone="error" dot />;
}

export type RejectionStatus = "none" | "pending" | "approved" | "denied";

const REJECTION_META: Record<
  Exclude<RejectionStatus, "none">,
  { label: string; tone: BadgeTone }
> = {
  pending: { label: "Rejection Pending", tone: "warning" },
  approved: { label: "Rejection Approved", tone: "neutral" },
  denied: { label: "Rejection Denied", tone: "error" },
};

export function RejectionBadge({ status }: { status: RejectionStatus }) {
  if (status === "none") return null;
  const meta = REJECTION_META[status];
  return <Badge label={meta.label} tone={meta.tone} />;
}

export type PriorityLevel = "High" | "Medium" | "Low";

const PRIORITY_META: Record<PriorityLevel, BadgeTone> = {
  High: "error",
  Medium: "warning",
  Low: "accent",
};

export function PriorityBadge({ priority }: { priority: PriorityLevel }) {
  return <Badge label={priority} tone={PRIORITY_META[priority]} />;
}
