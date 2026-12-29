import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppCard, AppText } from "../../../components";
import type { RejectionSummary } from "../../../services/taskService";
import { colors, radius, spacing } from "../../../theme";
import { formatRelativeTime } from "../../../utils/dateUtils";

export interface RejectionStatusCardProps {
  rejectionStatus: "none" | "pending" | "approved" | "denied";
  summary?: RejectionSummary;
}

/**
 * Displays rejection request status, reason, and Admin decision separately
 * from ordinary task progress updates.
 */
export function RejectionStatusCard({
  rejectionStatus,
  summary,
}: RejectionStatusCardProps) {
  if (rejectionStatus === "none" && !summary?.latest_request) {
    return null;
  }

  const isPending = rejectionStatus === "pending";
  const isApproved = rejectionStatus === "approved";

  const accent = isPending
    ? colors.warning
    : isApproved
      ? colors.success
      : colors.danger;
  const bg = isPending
    ? colors.warningBg
    : isApproved
      ? colors.successBg
      : colors.dangerBg;
  const title = isPending
    ? "Rejection Request Pending"
    : isApproved
      ? "Rejection Approved"
      : "Rejection Denied";
  const subtitle = isPending
    ? "Waiting for Admin review. You remain responsible for this task until a decision is made."
    : isApproved
      ? "You have been released from this task."
      : "You remain responsible for this task. Your monthly rejection quota was not used.";
  const icon = isPending
    ? ("hourglass-outline" as const)
    : isApproved
      ? ("checkmark-circle-outline" as const)
      : ("close-circle-outline" as const);

  return (
    <AppCard
      variant="elevated"
      accentColor={accent}
      padding="lg"
      style={styles.card}
    >
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: bg }]}>
          <Ionicons name={icon} size={15} color={accent} />
          <AppText variant="caption" weight="700" style={{ color: accent }}>
            {title}
          </AppText>
        </View>
        {summary?.latest_request?.created_at ? (
          <AppText variant="caption" color="muted" tabularNums>
            {formatRelativeTime(summary.latest_request.created_at)}
          </AppText>
        ) : null}
      </View>

      <AppText variant="bodySm" color="textSecondary">
        {subtitle}
      </AppText>

      {summary?.latest_request?.reason ? (
        <View style={styles.detailBox}>
          <AppText variant="caption" weight="600" color="muted">
            Your reason
          </AppText>
          <AppText variant="bodySm" color="text">
            {summary.latest_request.reason}
          </AppText>
        </View>
      ) : null}

      {summary?.latest_decision ? (
        <View style={styles.detailBox}>
          <View style={styles.decisionHeader}>
            <AppText variant="caption" weight="600" color="muted">
              Admin decision
            </AppText>
            <AppText variant="caption" color="muted" tabularNums>
              {formatRelativeTime(summary.latest_decision.created_at)}
            </AppText>
          </View>
          <AppText variant="bodySm" color="text">
            {summary.latest_decision.note ?? "No remarks provided."}
          </AppText>
        </View>
      ) : null}
    </AppCard>
  );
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
  detailBox: {
    backgroundColor: colors.canvas,
    borderRadius: radius.button,
    padding: spacing.sm + 2,
    gap: 3,
    borderWidth: 1,
    borderColor: colors.line,
  },
  decisionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
