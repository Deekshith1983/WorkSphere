import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  AppCard,
  AppText,
  PriorityBadge,
  StatusBadge,
  StepDots,
  type WorkSphereStatus,
} from "../../../components";
import type { MyTaskItem } from "../../../services/taskService";
import { colors, radius, spacing } from "../../../theme";
import { formatDueLabel } from "../../../utils/dateUtils";
import {
  formatShortDate,
  getDisplayTaskStatus,
  getTaskAccentColor,
  getTaskStepCount,
  hasCoordinates,
} from "../../../utils/taskUtils";

export interface TaskCardProps {
  item: MyTaskItem;
  onPress: () => void;
}

export function TaskCard({ item, onPress }: TaskCardProps) {
  const showOverdue =
    item.is_overdue && item.status !== "submitted" && item.status !== "approved";
  const accentColor = getTaskAccentColor(item.status, item.is_overdue);
  const displayStatus = getDisplayTaskStatus(
    item.status,
    item.rejection_status,
    item.is_overdue
  );
  const badgeStatus = displayStatus.status as WorkSphereStatus;
  const hasLoc = hasCoordinates(item.latitude, item.longitude);

  return (
    <AppCard
      variant="elevated"
      accentColor={accentColor}
      onPress={onPress}
      padding="lg"
      style={styles.card}
    >
      {/* Top row: status + priority + deadline */}
      <View style={styles.topRow}>
        <View style={styles.badges}>
          <StatusBadge status={badgeStatus} labelOverride={displayStatus.label} />
          {displayStatus.isOverdue ? <StatusBadge status="overdue" /> : null}
          {item.item_type === "task" && item.priority ? (
            <PriorityBadge priority={item.priority} />
          ) : (
            <View style={styles.issuePill}>
              <AppText variant="caption" color="warning" weight="600">
                Issue
              </AppText>
            </View>
          )}
        </View>
        <AppText
          variant="caption"
          color={showOverdue ? "danger" : "muted"}
          weight={showOverdue ? "600" : "400"}
          tabularNums
        >
          {formatDueLabel(item.due_at)}
        </AppText>
      </View>

      {/* Title & short description */}
      <AppText
        variant="subtitle"
        weight="700"
        color="text"
        numberOfLines={2}
        style={styles.title}
      >
        {item.title}
      </AppText>

      {item.description ? (
        <AppText
          variant="bodySm"
          color="muted"
          numberOfLines={2}
          style={styles.description}
        >
          {item.description}
        </AppText>
      ) : null}

      {/* Metadata footer */}
      <View style={styles.bottomRow}>
        <View style={styles.metaGroup}>
          {item.start_date ? (
            <View style={styles.metaItem}>
              <Ionicons
                name="calendar-outline"
                size={13}
                color={colors.muted}
              />
              <AppText variant="caption" color="muted" tabularNums>
                Starts {formatShortDate(item.start_date)}
              </AppText>
            </View>
          ) : null}

          {hasLoc ? (
            <View style={styles.metaItem}>
              <Ionicons
                name="location-outline"
                size={13}
                color={colors.teal}
              />
              <AppText variant="caption" color="teal" weight="600">
                Location attached
              </AppText>
            </View>
          ) : null}
        </View>

        {item.item_type === "task" ? (
          <StepDots
            total={4}
            completed={getTaskStepCount(item.status)}
            activeColor={accentColor}
          />
        ) : null}
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.xs,
  },
  originRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.xs + 2,
  },
  originPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  originIssue: {
    backgroundColor: colors.warningBg,
  },
  originRegular: {
    backgroundColor: "#ECFDF5",
  },
  originSub: {
    marginTop: spacing.xs,
    fontStyle: "italic",
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  badges: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    flexShrink: 1,
    flexWrap: "wrap",
  },
  issuePill: {
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  title: {
    marginTop: spacing.sm + 2,
  },
  description: {
    marginTop: 4,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  metaGroup: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.md,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
