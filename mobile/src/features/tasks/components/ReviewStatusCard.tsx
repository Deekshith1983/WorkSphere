import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppCard, AppText } from "../../../components";
import type { TaskStatus, TaskUpdateItem } from "../../../services/taskService";
import { colors, radius, spacing } from "../../../theme";
import { formatRelativeTime } from "../../../utils/dateUtils";

export interface ReviewStatusCardProps {
  status: TaskStatus;
  updates: TaskUpdateItem[];
  currentUserId?: number;
}

/**
 * Displays the latest task submission summary and Admin review outcome
 * (In Review / Approved / Changes Requested) derived from task_updates.
 */
export function ReviewStatusCard({
  status,
  updates,
  currentUserId,
}: ReviewStatusCardProps) {
  const latestSubmission =
    [...updates].reverse().find((u) => u.status === "submitted") ?? null;

  const latestApproval =
    status === "approved"
      ? [...updates].reverse().find((u) => u.status === "approved") ?? null
      : null;

  // Detect changes requested: an Admin-authored in_progress update after the last submission
  const latestSubmissionIndex = latestSubmission
    ? updates.findIndex((u) => u.id === latestSubmission.id)
    : -1;

  const changesRequestedEntry =
    status === "in_progress" && latestSubmissionIndex >= 0
      ? [...updates]
          .slice(latestSubmissionIndex + 1)
          .reverse()
          .find(
            (u) =>
              u.status === "in_progress" &&
              (currentUserId == null || u.user_id !== currentUserId)
          ) ?? null
      : null;

  if (status === "submitted" && latestSubmission) {
    return (
      <AppCard
        variant="elevated"
        accentColor={colors.teal}
        padding="lg"
        style={styles.card}
      >
        <View style={styles.headerRow}>
          <View style={[styles.badge, { backgroundColor: colors.tealSoft }]}>
            <Ionicons name="hourglass-outline" size={15} color={colors.teal} />
            <AppText variant="caption" weight="700" color="teal">
              In Review · Submitted
            </AppText>
          </View>
          <AppText variant="caption" color="muted" tabularNums>
            {formatRelativeTime(latestSubmission.created_at)}
          </AppText>
        </View>
        <AppText variant="bodySm" color="textSecondary">
          Your completed work is awaiting Manager / Admin review.
        </AppText>
        {latestSubmission.note ? (
          <View style={styles.box}>
            <AppText variant="caption" weight="600" color="muted">
              Final work summary
            </AppText>
            <AppText variant="bodySm" color="text">
              {latestSubmission.note}
            </AppText>
          </View>
        ) : null}
      </AppCard>
    );
  }

  if (status === "approved") {
    return (
      <AppCard
        variant="elevated"
        accentColor={colors.success}
        padding="lg"
        style={styles.card}
      >
        <View style={styles.headerRow}>
          <View style={[styles.badge, { backgroundColor: colors.successBg }]}>
            <Ionicons
              name="checkmark-circle-outline"
              size={15}
              color={colors.success}
            />
            <AppText variant="caption" weight="700" color="success">
              Completed · Approved
            </AppText>
          </View>
          {latestApproval?.created_at ? (
            <AppText variant="caption" color="muted" tabularNums>
              {formatRelativeTime(latestApproval.created_at)}
            </AppText>
          ) : null}
        </View>
        {latestApproval?.note ? (
          <View style={styles.box}>
            <AppText variant="caption" weight="600" color="muted">
              Admin remarks
            </AppText>
            <AppText variant="bodySm" color="text">
              {latestApproval.note}
            </AppText>
          </View>
        ) : null}
        {latestSubmission?.note ? (
          <View style={styles.box}>
            <AppText variant="caption" weight="600" color="muted">
              Final work summary
            </AppText>
            <AppText variant="bodySm" color="text">
              {latestSubmission.note}
            </AppText>
          </View>
        ) : null}
      </AppCard>
    );
  }

  if (changesRequestedEntry) {
    return (
      <AppCard
        variant="elevated"
        accentColor={colors.warning}
        padding="lg"
        style={styles.card}
      >
        <View style={styles.headerRow}>
          <View style={[styles.badge, { backgroundColor: colors.warningBg }]}>
            <Ionicons
              name="refresh-circle-outline"
              size={15}
              color={colors.warning}
            />
            <AppText variant="caption" weight="700" color="warning">
              Changes Requested
            </AppText>
          </View>
          <AppText variant="caption" color="muted" tabularNums>
            {formatRelativeTime(changesRequestedEntry.created_at)}
          </AppText>
        </View>
        <AppText variant="bodySm" color="textSecondary">
          Manager / Admin requested updates. Add your changes and resubmit when
          ready.
        </AppText>
        {changesRequestedEntry.note ? (
          <View style={styles.box}>
            <AppText variant="caption" weight="600" color="muted">
              Admin feedback
            </AppText>
            <AppText variant="bodySm" color="text">
              {changesRequestedEntry.note}
            </AppText>
          </View>
        ) : null}
      </AppCard>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm + 2,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  box: {
    backgroundColor: colors.canvas,
    borderRadius: radius.button,
    padding: spacing.sm + 2,
    gap: 3,
    borderWidth: 1,
    borderColor: colors.line,
  },
});
