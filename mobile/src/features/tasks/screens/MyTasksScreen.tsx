import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppCard,
  AppHeader,
  AppText,
  PriorityBadge,
  StatusBadge,
  StepDots,
  type PriorityLevel,
  type WorkSphereStatus,
} from "../../../components";
import type { TasksStackParamList } from "../../../navigation/navigationTypes";
import { colors, radius, spacing } from "../../../theme";

type Props = NativeStackScreenProps<TasksStackParamList, "MyTasks">;
type FilterKey = "all" | "overdue" | "in_progress" | "assigned";

interface PreviewTaskItem {
  id: number;
  itemType: "task" | "issue";
  group: "Overdue" | "Today" | "Later";
  title: string;
  location: string;
  dueLabel: string;
  status: WorkSphereStatus;
  priority: PriorityLevel;
  accent: string;
  stepsDone: number;
}

const PREVIEW_ITEMS: PreviewTaskItem[] = [
  {
    id: 101,
    itemType: "task",
    group: "Overdue",
    title: "Generator Oil Level Check",
    location: "North Yard Depot",
    dueLabel: "27 Dec, 6:00 PM",
    status: "overdue",
    priority: "High",
    accent: colors.danger,
    stepsDone: 2,
  },
  {
    id: 102,
    itemType: "task",
    group: "Today",
    title: "HVAC Compressor Inspection",
    location: "Sector 4 Substation",
    dueLabel: "Today, 4:00 PM",
    status: "in_progress",
    priority: "High",
    accent: colors.info,
    stepsDone: 2,
  },
  {
    id: 103,
    itemType: "issue",
    group: "Today",
    title: "Coolant Valve Leak (Issue)",
    location: "East Grid Annex",
    dueLabel: "Today, 6:30 PM",
    status: "assigned",
    priority: "Medium",
    accent: colors.warning,
    stepsDone: 1,
  },
  {
    id: 104,
    itemType: "task",
    group: "Later",
    title: "Panel Breaker Calibration",
    location: "West Wing Plant",
    dueLabel: "30 Dec, 5:00 PM",
    status: "assigned",
    priority: "Low",
    accent: colors.teal,
    stepsDone: 0,
  },
];

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: "all", label: "All (4)" },
  { key: "overdue", label: "Overdue (1)" },
  { key: "in_progress", label: "In progress (1)" },
  { key: "assigned", label: "Assigned (2)" },
];

export function MyTasksScreen({ navigation }: Props) {
  const [filter, setFilter] = useState<FilterKey>("all");

  const filtered =
    filter === "all"
      ? PREVIEW_ITEMS
      : PREVIEW_ITEMS.filter((item) => item.status === filter);

  const groups: Array<"Overdue" | "Today" | "Later"> = ["Overdue", "Today", "Later"];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle={`${PREVIEW_ITEMS.length} assigned items`}
        title="My Tasks"
        showNotifications
        unreadCount={2}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
        style={styles.filterScroll}
      >
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[
                styles.chip,
                active ? styles.chipActive : styles.chipIdle,
              ]}
            >
              <AppText
                variant="caption"
                weight="600"
                color={active ? "teal" : "muted"}
              >
                {f.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {groups.map((group) => {
          const items = filtered.filter((i) => i.group === group);
          if (items.length === 0) return null;

          return (
            <View key={group} style={styles.group}>
              <View style={styles.groupHeader}>
                <AppText
                  variant="subtitle"
                  weight="700"
                  color={group === "Overdue" ? "danger" : "text"}
                >
                  {group}
                </AppText>
                <AppText variant="caption" color="muted" tabularNums>
                  {items.length} {items.length === 1 ? "item" : "items"}
                </AppText>
              </View>

              {items.map((item) => (
                <AppCard
                  key={`${item.itemType}-${item.id}`}
                  variant="elevated"
                  accentColor={item.accent}
                  onPress={() =>
                    navigation.navigate("TaskDetails", {
                      taskId: item.id,
                      itemType: item.itemType,
                    })
                  }
                  style={styles.card}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.badges}>
                      <StatusBadge status={item.status} />
                      <PriorityBadge priority={item.priority} />
                    </View>
                    <AppText variant="caption" color="muted" tabularNums>
                      {item.dueLabel}
                    </AppText>
                  </View>

                  <AppText variant="subtitle" weight="700" color="text" style={styles.title}>
                    {item.title}
                  </AppText>

                  <View style={styles.bottomRow}>
                    <View style={styles.locRow}>
                      <Ionicons name="location-outline" size={14} color={colors.muted} />
                      <AppText variant="caption" color="muted">
                        {item.location}
                      </AppText>
                    </View>
                    <StepDots total={3} completed={item.stepsDone} activeColor={item.accent} />
                  </View>
                </AppCard>
              ))}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  filterScroll: {
    flexGrow: 0,
  },
  filterRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: colors.mint,
    borderColor: colors.teal,
  },
  chipIdle: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["3xl"],
    gap: spacing.lg,
  },
  group: {
    gap: spacing.sm + 2,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  card: {
    marginBottom: spacing.xs,
  },
  rowBetween: {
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
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
