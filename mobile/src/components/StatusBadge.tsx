import { StyleSheet, View } from "react-native";

import { colors, radius, spacing } from "../theme";
import { AppText } from "./AppText";

export type WorkSphereStatus =
  | "assigned"
  | "accepted"
  | "rejected"
  | "in_progress"
  | "rejection_review"
  | "in_review"
  | "submitted"
  | "approved"
  | "overdue"
  | "reported"
  | "completed"
  | "resolved"
  | "closed"
  | "Present"
  | "Incomplete"
  | "Absent"
  | "Upcoming"
  | "late"
  | "in_time";

interface StatusStyle {
  label: string;
  bg: string;
  border: string;
  text: keyof typeof colors;
  dot: string;
}

const STATUS_MAP: Record<WorkSphereStatus, StatusStyle> = {
  assigned: {
    label: "Assigned",
    bg: colors.neutralStatusBg,
    border: colors.neutralStatusBorder,
    text: "neutralStatus",
    dot: colors.neutralStatus,
  },
  accepted: {
    label: "Accepted",
    bg: colors.warningBg,
    border: colors.warningBorder,
    text: "warning",
    dot: colors.warning,
  },
  rejected: {
    label: "Rejected",
    bg: colors.dangerBg,
    border: colors.dangerBorder,
    text: "danger",
    dot: colors.danger,
  },
  in_progress: {
    label: "In progress",
    bg: colors.infoBg,
    border: colors.infoBorder,
    text: "info",
    dot: colors.info,
  },
  rejection_review: {
    label: "Rejection Review",
    bg: colors.warningBg,
    border: colors.warningBorder,
    text: "warning",
    dot: colors.warning,
  },
  in_review: {
    label: "In Review",
    bg: colors.tealSoft,
    border: colors.mintBorder,
    text: "teal",
    dot: colors.teal,
  },
  submitted: {
    label: "Submitted",
    bg: colors.tealSoft,
    border: colors.mintBorder,
    text: "teal",
    dot: colors.teal,
  },
  approved: {
    label: "Approved",
    bg: colors.successBg,
    border: colors.successBorder,
    text: "success",
    dot: colors.success,
  },
  overdue: {
    label: "Overdue",
    bg: colors.dangerBg,
    border: colors.dangerBorder,
    text: "danger",
    dot: colors.danger,
  },
  reported: {
    label: "Reported",
    bg: colors.warningBg,
    border: colors.warningBorder,
    text: "warning",
    dot: colors.warning,
  },
  completed: {
    label: "Completed",
    bg: colors.successBg,
    border: colors.successBorder,
    text: "success",
    dot: colors.success,
  },
  resolved: {
    label: "Resolved",
    bg: colors.successBg,
    border: colors.successBorder,
    text: "success",
    dot: colors.success,
  },
  closed: {
    label: "Closed",
    bg: colors.neutralStatusBg,
    border: colors.neutralStatusBorder,
    text: "neutralStatus",
    dot: colors.neutralStatus,
  },
  Present: {
    label: "Present",
    bg: colors.successBg,
    border: colors.successBorder,
    text: "success",
    dot: colors.success,
  },
  Incomplete: {
    label: "Incomplete",
    bg: colors.warningBg,
    border: colors.warningBorder,
    text: "warning",
    dot: colors.warning,
  },
  Absent: {
    label: "Absent",
    bg: colors.dangerBg,
    border: colors.dangerBorder,
    text: "danger",
    dot: colors.danger,
  },
  Upcoming: {
    label: "Upcoming",
    bg: colors.neutralStatusBg,
    border: colors.neutralStatusBorder,
    text: "neutralStatus",
    dot: colors.neutralStatus,
  },
  late: {
    label: "Late",
    bg: colors.warningBg,
    border: colors.warningBorder,
    text: "warning",
    dot: colors.warning,
  },
  in_time: {
    label: "In time",
    bg: colors.successBg,
    border: colors.successBorder,
    text: "success",
    dot: colors.success,
  },
};

export interface StatusBadgeProps {
  status: WorkSphereStatus;
  labelOverride?: string;
}

export function StatusBadge({ status, labelOverride }: StatusBadgeProps) {
  const cfg = STATUS_MAP[status];
  const label = labelOverride ?? cfg.label;

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Status: ${label}`}
      style={[
        styles.pill,
        { backgroundColor: cfg.bg, borderColor: cfg.border },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: cfg.dot }]} />
      <AppText variant="caption" weight="600" color={cfg.text}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
    marginRight: spacing.xs + 2,
  },
});
