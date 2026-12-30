import { Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  AppButton,
  AppCard,
  AppText,
  PriorityBadge,
} from "../../../components";
import type { MyTaskItem } from "../../../services/taskService";
import { colors, spacing } from "../../../theme";
import { formatDueLabel } from "../../../utils/dateUtils";

export interface OverdueTasksSectionProps {
  items: MyTaskItem[];
  loading: boolean;
  error: string | null;
  onSelectItem: (item: MyTaskItem) => void;
  onRetry: () => void;
}

export function OverdueTasksSection({
  items,
  loading,
  error,
  onSelectItem,
  onRetry,
}: OverdueTasksSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="title" color="text">
          Overdue tasks
        </AppText>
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
          <Ionicons
            name="checkmark-circle-outline"
            size={22}
            color={colors.teal}
          />
          <AppText variant="bodySm" color="muted">
            No overdue tasks right now.
          </AppText>
        </AppCard>
      ) : (
        <View style={styles.list}>
          {items.map((item) => (
            <Pressable
              key={`${item.item_type}-${item.id}`}
              onPress={() => onSelectItem(item)}
            >
              <AppCard
                variant="elevated"
                accentColor={colors.danger}
                padding="lg"
              >
                <View style={styles.topRow}>
                  {item.priority ? (
                    <PriorityBadge priority={item.priority} />
                  ) : (
                    <View />
                  )}
                  <View style={styles.dueRow}>
                    <Ionicons
                      name="time-outline"
                      size={13}
                      color={colors.danger}
                    />
                    <AppText
                      variant="caption"
                      color="danger"
                      weight="600"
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
              </AppCard>
            </Pressable>
          ))}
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
});
