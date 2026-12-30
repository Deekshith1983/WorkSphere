import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  AppButton,
  AppCard,
  AppText,
  PriorityBadge,
  StatusBadge,
} from "../../../components";
import type { MyTaskItem } from "../../../services/taskService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatDueLabel } from "../../../utils/dateUtils";

export interface UpcomingDeadlinesSectionProps {
  items: MyTaskItem[];
  loading: boolean;
  error: string | null;
  onViewAll: () => void;
  onSelectItem: (item: MyTaskItem) => void;
  onRetry: () => void;
}

export function UpcomingDeadlinesSection({
  items,
  loading,
  error,
  onViewAll,
  onSelectItem,
  onRetry,
}: UpcomingDeadlinesSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="title" color="text">
          Upcoming deadlines
        </AppText>
        <AppButton
          title="View all"
          variant="ghost"
          size="sm"
          fullWidth={false}
          onPress={onViewAll}
          rightIcon={
            <Ionicons
              name="chevron-forward"
              size={sizes.iconSm}
              color={colors.teal}
            />
          }
        />
      </View>

      {error ? (
        <AppCard variant="outlined" padding="lg" style={styles.emptyCard}>
          <AppText variant="bodySm" color="danger">
            {error}
          </AppText>
          <AppButton
            title="Retry"
            variant="outline"
            size="sm"
            fullWidth={false}
            onPress={onRetry}
          />
        </AppCard>
      ) : !loading && items.length === 0 ? (
        <AppCard variant="outlined" padding="lg" style={styles.emptyCard}>
          <Ionicons name="checkmark-done-outline" size={22} color={colors.teal} />
          <AppText variant="bodySm" color="muted">
            No deadlines due in the next 2 days.
          </AppText>
        </AppCard>
      ) : (
        <View style={styles.list}>
          {items.map((item) => {
            const badgeStatus = item.is_overdue
              ? "overdue"
              : (item.status as
                  | "assigned"
                  | "accepted"
                  | "in_progress"
                  | "submitted"
                  | "approved"
                  | "rejected");
            const accentColor = item.is_overdue
              ? colors.danger
              : item.status === "in_progress"
                ? colors.info
                : colors.teal;

            return (
              <Pressable key={`${item.item_type}-${item.id}`} onPress={() => onSelectItem(item)}>
                <AppCard
                  variant="elevated"
                  accentColor={accentColor}
                  padding="lg"
                >
                  <View style={styles.topRow}>
                    <StatusBadge status={badgeStatus} />
                    <View style={styles.dueRow}>
                      <Ionicons
                        name="time-outline"
                        size={13}
                        color={item.is_overdue ? colors.danger : colors.muted}
                      />
                      <AppText
                        variant="caption"
                        color={item.is_overdue ? "danger" : "muted"}
                        weight={item.is_overdue ? "600" : "400"}
                        tabularNums
                      >
                        {formatDueLabel(item.due_at)}
                      </AppText>
                    </View>
                  </View>

                  <AppText
                    variant="subtitle"
                    weight="700"
                    color="text"
                    numberOfLines={2}
                    style={styles.title}
                  >
                    {item.title}
                  </AppText>

                  <View style={styles.bottomRow}>
                    {item.item_type === "task" && item.priority ? (
                      <PriorityBadge priority={item.priority} />
                    ) : (
                      <View style={styles.issuePill}>
                        <AppText variant="caption" color="warning" weight="600">
                          Assigned Issue
                        </AppText>
                      </View>
                    )}
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={colors.muted}
                    />
                  </View>
                </AppCard>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.xs,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  emptyCard: {
    alignItems: "center",
    gap: spacing.xs + 2,
  },
  list: {
    gap: spacing.md,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  dueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  title: {
    marginTop: spacing.sm + 2,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
  },
  issuePill: {
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
});
