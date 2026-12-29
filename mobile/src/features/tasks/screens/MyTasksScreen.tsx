import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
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
import { colors, radius, spacing, typography } from "../../../theme";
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
type SortKey = "deadline" | "recent" | "priority_high" | "priority_low";

const GROUP_ORDER: TaskGroupKey[] = ["Overdue", "Today", "Later", "Completed"];

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: "deadline", label: "Nearest deadline" },
  { key: "recent", label: "Recently assigned" },
  { key: "priority_high", label: "Highest priority" },
  { key: "priority_low", label: "Lowest priority" },
];

const PRIORITY_RANK: Record<string, number> = {
  High: 3,
  Medium: 2,
  Low: 1,
};

export function MyTasksScreen({ navigation, route }: Props) {
  const [items, setItems] = useState<MyTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TaskFilterKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("deadline");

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

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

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

    const bySearch = q
      ? byFilter.filter((item) => {
          const titleMatch = item.title.toLowerCase().includes(q);
          const descMatch = (item.description ?? "").toLowerCase().includes(q);
          const issueTitleMatch = (item.original_issue?.title ?? "")
            .toLowerCase()
            .includes(q);
          const issueIdMatch =
            item.original_issue?.id != null &&
            `#${item.original_issue.id}`.includes(q);
          const issueRefMatch =
            item.issue_id != null && `issue #${item.issue_id}`.includes(q);
          return (
            titleMatch ||
            descMatch ||
            issueTitleMatch ||
            issueIdMatch ||
            issueRefMatch
          );
        })
      : byFilter;

    return [...bySearch].sort((a, b) => {
      if (sortBy === "recent") {
        return b.id - a.id;
      }
      if (sortBy === "priority_high") {
        return (
          (PRIORITY_RANK[b.priority ?? ""] ?? 0) -
          (PRIORITY_RANK[a.priority ?? ""] ?? 0)
        );
      }
      if (sortBy === "priority_low") {
        return (
          (PRIORITY_RANK[a.priority ?? ""] ?? 0) -
          (PRIORITY_RANK[b.priority ?? ""] ?? 0)
        );
      }
      const aTime = a.due_at ? new Date(a.due_at).getTime() : Infinity;
      const bTime = b.due_at ? new Date(b.due_at).getTime() : Infinity;
      return aTime - bTime;
    });
  }, [items, filter, searchQuery, sortBy]);

  const groupedSections = useMemo(() => {
    return GROUP_ORDER.map((group) => ({
      group,
      data: filteredAndSorted.filter(
        (item) => getTaskGroup(item.due_at, item.status, item.is_overdue) === group
      ),
    })).filter((s) => s.data.length > 0);
  }, [filteredAndSorted]);

  const showGrouped =
    filter === "all" && !searchQuery.trim() && sortBy === "deadline";

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle={`${items.length} ${items.length === 1 ? "assigned item" : "assigned items"}`}
        title="My Tasks"
        showNotifications
      />

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search tasks..."
            placeholderTextColor={colors.placeholder}
            style={[typography.bodySm, styles.searchInput]}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery("")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Status Filter Chips */}
      <TaskFilterChips
        options={filterOptions}
        selected={filter}
        onSelect={setFilter}
      />

      {/* Sort Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.sortScroll}
        contentContainerStyle={styles.sortRow}
      >
        <View style={styles.sortLabelWrap}>
          <Ionicons name="swap-vertical-outline" size={14} color={colors.muted} />
          <AppText variant="caption" color="muted">
            Sort:
          </AppText>
        </View>
        {SORT_OPTIONS.map((opt) => {
          const active = sortBy === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => setSortBy(opt.key)}
              style={[
                styles.sortChip,
                active ? styles.sortChipActive : styles.sortChipIdle,
              ]}
            >
              <AppText
                variant="caption"
                weight={active ? "700" : "500"}
                color={active ? "ink" : "muted"}
              >
                {opt.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.contentWrap}>
        <LoadingOverlay visible={loading && !refreshing} message="Loading tasks..." />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadTasks(false);
            }}
          />
        ) : !loading && filteredAndSorted.length === 0 ? (
          <EmptyState
            title={
              items.length === 0
                ? "No tasks assigned"
                : searchQuery.trim()
                  ? "No search matches"
                  : "No matching tasks"
            }
            message={
              items.length === 0
                ? "Regular and issue-based tasks assigned to you will appear here."
                : searchQuery.trim()
                  ? `No tasks match "${searchQuery.trim()}".`
                  : `There are no tasks under the "${filterOptions.find((f) => f.key === filter)?.label ?? filter}" filter.`
            }
            actionTitle={
              searchQuery.trim()
                ? "Clear search"
                : filter !== "all"
                  ? "Show all tasks"
                  : undefined
            }
            onAction={
              searchQuery.trim()
                ? () => setSearchQuery("")
                : filter !== "all"
                  ? () => setFilter("all")
                  : undefined
            }
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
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
              : filteredAndSorted.map((item) => (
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
  searchWrap: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm + 2,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.input,
    paddingHorizontal: spacing.md,
    minHeight: 42,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    paddingVertical: spacing.xs + 2,
  },
  sortScroll: {
    flexGrow: 0,
  },
  sortRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.xs + 2,
    alignItems: "center",
  },
  sortLabelWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginRight: 2,
  },
  sortChip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  sortChipActive: {
    backgroundColor: colors.surface,
    borderColor: colors.ink,
  },
  sortChipIdle: {
    backgroundColor: "transparent",
    borderColor: colors.line,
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
