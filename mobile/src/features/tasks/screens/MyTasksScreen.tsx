import { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppHeader,
  AppText,
  EmptyState,
  ErrorState,
} from "../../../components";
import type { TasksStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import { taskService, type MyTaskItem } from "../../../services/taskService";
import { colors, spacing } from "../../../theme";
import {
  getTaskGroup,
  type TaskFilterKey,
  type TaskGroupKey,
} from "../../../utils/taskUtils";
import { LoadingOverlay } from "../components/LoadingOverlay";
import { TaskCard } from "../components/TaskCard";
import {
  TaskFilterChips,
  type TaskFilterOption,
} from "../components/TaskFilterChips";

type Props = NativeStackScreenProps<TasksStackParamList, "MyTasks">;

const GROUP_ORDER: TaskGroupKey[] = ["Overdue", "Today", "Later", "Completed"];

export function MyTasksScreen({ navigation, route }: Props) {
  const [items, setItems] = useState<MyTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TaskFilterKey>("all");

  // Apply filter param when navigated from Dashboard pills
  useEffect(() => {
    const params = route.params;
    if (!params) return;
    if (params.overdueOnly) {
      setFilter("overdue");
    } else if (
      params.statusFilter === "assigned" ||
      params.statusFilter === "accepted" ||
      params.statusFilter === "in_progress" ||
      params.statusFilter === "submitted" ||
      params.statusFilter === "approved"
    ) {
      setFilter(params.statusFilter);
    }
  }, [route.params]);

  const loadTasks = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await taskService.getMyTasks({ page: 1, limit: 100 });
      setItems(res.data.items);
    } catch (err) {
      setError(
        isApiError(err) ? err.message : "Unable to load your tasks right now."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTasks(false);
    }, [loadTasks])
  );

  // Derived counts respecting backend rules (submitted & approved are never overdue)
  const filterOptions: TaskFilterOption[] = useMemo(() => {
    let assigned = 0;
    let accepted = 0;
    let inProgress = 0;
    let submitted = 0;
    let approved = 0;
    let overdue = 0;

    for (const item of items) {
      if (item.status === "assigned") assigned += 1;
      else if (item.status === "accepted") accepted += 1;
      else if (item.status === "in_progress") inProgress += 1;
      else if (item.status === "submitted") submitted += 1;
      else if (item.status === "approved") approved += 1;

      if (
        item.is_overdue &&
        item.status !== "submitted" &&
        item.status !== "approved"
      ) {
        overdue += 1;
      }
    }

    return [
      { key: "all", label: "All", count: items.length },
      { key: "assigned", label: "Assigned", count: assigned },
      { key: "accepted", label: "Accepted", count: accepted },
      { key: "in_progress", label: "In Progress", count: inProgress },
      { key: "submitted", label: "Submitted", count: submitted },
      { key: "approved", label: "Approved", count: approved },
      { key: "overdue", label: "Overdue", count: overdue },
    ];
  }, [items]);

  const filteredTasks = useMemo(() => {
    const byFilter = items.filter((item) => {
      if (filter === "all") return true;
      if (filter === "overdue") {
        return (
          item.is_overdue &&
          item.status !== "submitted" &&
          item.status !== "approved"
        );
      }
      return item.status === filter;
    });

    return [...byFilter].sort((a, b) => {
      const aTime = a.due_at ? new Date(a.due_at).getTime() : Infinity;
      const bTime = b.due_at ? new Date(b.due_at).getTime() : Infinity;
      return aTime - bTime;
    });
  }, [items, filter]);

  const groupedSections = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      group,
      data: filteredTasks.filter(
        (item) => getTaskGroup(item.due_at, item.status, item.is_overdue) === group
      ),
    })).filter((s) => s.data.length > 0);
  }, [filteredTasks]);

  const showGrouped = filter === "all";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle={`${items.length} ${items.length === 1 ? "assigned item" : "assigned items"}`}
        title="My Tasks"
        showNotifications
      />

      {/* Status Filter Chips */}
      <TaskFilterChips
        options={filterOptions}
        selected={filter}
        onSelect={setFilter}
      />

      <View style={styles.contentWrap}>
        <LoadingOverlay visible={loading && !refreshing} message="Loading tasks..." />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadTasks(false);
            }}
          />
        ) : !loading && filteredTasks.length === 0 ? (
          <EmptyState
            title={
              items.length === 0 ? "No tasks assigned" : "No matching tasks"
            }
            message={
              items.length === 0
                ? "Regular and issue-based tasks assigned to you will appear here."
                : `There are no tasks under the "${filterOptions.find((f) => f.key === filter)?.label ?? filter}" filter.`
            }
            actionTitle={filter !== "all" ? "Show all tasks" : undefined}
            onAction={filter !== "all" ? () => setFilter("all") : undefined}
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void loadTasks(true);
                }}
                tintColor={colors.teal}
                colors={[colors.teal]}
              />
            }
          >
            {showGrouped
              ? groupedSections.map((section) => (
                  <View key={section.group} style={styles.group}>
                    <View style={styles.groupHeader}>
                      <AppText
                        variant="subtitle"
                        weight="700"
                        color={section.group === "Overdue" ? "danger" : "text"}
                      >
                        {section.group}
                      </AppText>
                      <AppText variant="caption" color="muted" tabularNums>
                        {section.data.length}{" "}
                        {section.data.length === 1 ? "item" : "items"}
                      </AppText>
                    </View>

                    {section.data.map((item) => (
                      <TaskCard
                        key={`${item.item_type}-${item.id}`}
                        item={item}
                        onPress={() =>
                          navigation.navigate("TaskDetails", {
                            taskId: item.id,
                            itemType: item.item_type,
                          })
                        }
                      />
                    ))}
                  </View>
                ))
              : filteredTasks.map((item) => (
                  <TaskCard
                    key={`${item.item_type}-${item.id}`}
                    item={item}
                    onPress={() =>
                      navigation.navigate("TaskDetails", {
                        taskId: item.id,
                        itemType: item.item_type,
                      })
                    }
                  />
                ))}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  contentWrap: {
    flex: 1,
    position: "relative",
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
});
