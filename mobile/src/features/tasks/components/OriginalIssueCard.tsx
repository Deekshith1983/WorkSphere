import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppCard, AppText, StatusBadge, type WorkSphereStatus } from "../../../components";
import type { OriginalIssueDetails } from "../../../services/taskService";
import { colors, radius, spacing } from "../../../theme";
import { formatShortDate, hasCoordinates } from "../../../utils/taskUtils";
import { TaskAttachmentsSection } from "./TaskAttachmentsSection";

export interface OriginalIssueCardProps {
  issue: OriginalIssueDetails;
}

/**
 * Displays the original reported issue linked to an issue-based task.
 * Read-only reference; keeps the original issue as a separate database record.
 */
export function OriginalIssueCard({ issue }: OriginalIssueCardProps) {
  const badgeStatus = (
    issue.status === "resolved" || issue.status === "closed"
      ? "completed"
      : issue.status
  ) as WorkSphereStatus;

  return (
    <View style={styles.wrapper}>
      <AppCard
        variant="elevated"
        accentColor={colors.warning}
        padding="lg"
        style={styles.card}
      >
        <View style={styles.headerRow}>
          <View style={styles.originBadge}>
            <Ionicons name="git-branch-outline" size={14} color={colors.warning} />
            <AppText variant="caption" weight="700" color="warning">
              Original Reported Issue · #{issue.id}
            </AppText>
          </View>
          <StatusBadge status={badgeStatus} />
        </View>

        <AppText variant="subtitle" weight="700" color="ink">
          {issue.title}
        </AppText>

        {issue.description ? (
          <AppText variant="bodySm" color="textSecondary" style={styles.desc}>
            {issue.description}
          </AppText>
        ) : null}

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={13} color={colors.muted} />
            <AppText variant="caption" color="muted" tabularNums>
              Reported {formatShortDate(issue.created_at)}
            </AppText>
          </View>
          {hasCoordinates(issue.latitude, issue.longitude) ? (
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={13} color={colors.teal} />
              <AppText variant="caption" color="teal" weight="600" tabularNums>
                {issue.latitude!.toFixed(4)}, {issue.longitude!.toFixed(4)}
              </AppText>
            </View>
          ) : null}
        </View>
      </AppCard>

      {issue.attachments.length > 0 ? (
        <TaskAttachmentsSection
          title="Original Issue Photos"
          attachments={issue.attachments}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.md,
  },
  card: {
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  originBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  desc: {
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
