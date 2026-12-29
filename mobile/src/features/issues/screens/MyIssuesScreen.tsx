import { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  ErrorState,
  StatusBadge,
  StepDots,
  type WorkSphereStatus,
} from "../../../components";
import type { IssuesStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import { issueService, type IssueItem } from "../../../services/issueService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatDueLabel, formatRelativeTime } from "../../../utils/dateUtils";
import { hasCoordinates } from "../../../utils/taskUtils";
import { LoadingOverlay } from "../../tasks/components/LoadingOverlay";

type Props = NativeStackScreenProps<IssuesStackParamList, "MyIssues">;
type IssueFilterKey =
  | "all"
  | "reported"
  | "assigned"
  | "in_progress"
  | "completed";

function getIssueAccent(status: string): string {
  switch (status) {
    case "assigned":
      return colors.info;
    case "in_progress":
      return colors.teal;
    case "completed":
    case "resolved":
    case "closed":
      return colors.success;
    default:
      return colors.warning;
  }
}

function getIssueSteps(status: string): number {
  switch (status) {
    case "reported":
      return 1;
    case "assigned":
      return 2;
    case "in_progress":
      return 3;
    case "completed":
    case "resolved":
    case "closed":
      return 4;
    default:
      return 1;
  }
}

export function MyIssuesScreen({ navigation }: Props) {
  const [items, setItems] = useState<IssueItem[]>([]);
  const [filter, setFilter] = useState<IssueFilterKey>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadIssues = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await issueService.getMyIssues({ page: 1, limit: 100 });
      setItems(res.data.items);
    } catch (err) {
      setError(
        isApiError(err) ? err.message : "Unable to load your issues right now."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadIssues(false);
    }, [loadIssues])
  );

  const filters = useMemo(() => {
    const count = (k: IssueFilterKey) =>
      k === "all"
        ? items.length
        : k === "completed"
          ? items.filter((i) =>
              ["completed", "resolved", "closed"].includes(i.status)
            ).length
          : items.filter((i) => i.status === k).length;

    return [
      { key: "all" as const, label: "All", count: count("all") },
      { key: "reported" as const, label: "Reported", count: count("reported") },
      { key: "assigned" as const, label: "Assigned", count: count("assigned") },
      {
        key: "in_progress" as const,
        label: "In Progress",
        count: count("in_progress"),
      },
      {
        key: "completed" as const,
        label: "Completed",
        count: count("completed"),
      },
    ];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (filter === "all") return items;
    if (filter === "completed") {
      return items.filter((i) =>
        ["completed", "resolved", "closed"].includes(i.status)
      );
    }
    return items.filter((i) => i.status === filter);
  }, [items, filter]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle={`${items.length} ${items.length === 1 ? "reported issue" : "reported issues"}`}
        title="My Issues"
        showNotifications
      />

      <View style={styles.topAction}>
        <AppButton
          title="Report new issue"
          onPress={() => navigation.navigate("ReportIssue")}
          leftIcon={
            <Ionicons name="add" size={sizes.iconMd} color={colors.onTeal} />
          }
        />
      </View>

      {/* Status Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {filters.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[
                styles.chip,
                active ? styles.chipActive : styles.chipIdle,
              ]}
            >
              <AppText
                variant="caption"
                weight="600"
                color={active ? "teal" : "muted"}
                tabularNums
              >
                {f.label} ({f.count})
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.contentWrap}>
        <LoadingOverlay
          visible={loading && !refreshing}
          message="Loading issues..."
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadIssues(false);
            }}
          />
        ) : !loading && filteredItems.length === 0 ? (
          <EmptyState
            title={
              items.length === 0 ? "No issues reported" : "No matching issues"
            }
            message={
              items.length === 0
                ? "Report workplace or field issues here and track their resolution."
                : "No issues match the selected status filter."
            }
            actionTitle={filter !== "all" ? "Show all issues" : undefined}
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
                  void loadIssues(true);
                }}
                tintColor={colors.teal}
                colors={[colors.teal]}
              />
            }
          >
            {filteredItems.map((issue) => {
              const accent = getIssueAccent(issue.status);
              const hasLoc = hasCoordinates(issue.latitude, issue.longitude);
              const badgeStatus = (
                issue.status === "resolved" || issue.status === "closed"
                  ? "completed"
                  : issue.status
              ) as WorkSphereStatus;

              return (
                <AppCard
                  key={issue.id}
                  variant="elevated"
                  accentColor={accent}
                  padding="lg"
                  onPress={() =>
                    navigation.navigate("IssueDetails", { issueId: issue.id })
                  }
                >
                  <View style={styles.topRow}>
                    <StatusBadge status={badgeStatus} />
                    <AppText variant="caption" color="muted" tabularNums>
                      {formatRelativeTime(issue.created_at)}
                    </AppText>
                  </View>

                  <AppText
                    variant="subtitle"
                    weight="700"
                    color="text"
                    numberOfLines={2}
                    style={styles.title}
                  >
                    {issue.title}
                  </AppText>

                  {issue.description ? (
                    <AppText
                      variant="bodySm"
                      color="muted"
                      numberOfLines={2}
                      style={styles.desc}
                    >
                      {issue.description}
                    </AppText>
                  ) : null}

                  <View style={styles.bottomRow}>
                    <View style={styles.metaGroup}>
                      {issue.assigned_to != null ? (
                        <View style={styles.metaItem}>
                          <Ionicons
                            name="person-outline"
                            size={13}
                            color={colors.muted}
                          />
                          <AppText variant="caption" color="muted">
                            Assigned
                          </AppText>
                        </View>
                      ) : null}
                      {issue.due_at ? (
                        <View style={styles.metaItem}>
                          <Ionicons
                            name="time-outline"
                            size={13}
                            color={colors.muted}
                          />
                          <AppText variant="caption" color="muted" tabularNums>
                            {formatDueLabel(issue.due_at)}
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
                            GPS
                          </AppText>
                        </View>
                      ) : null}
                    </View>

                    <StepDots
                      total={4}
                      completed={getIssueSteps(issue.status)}
                      activeColor={accent}
                    />
                  </View>
                </AppCard>
              );
            })}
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
  topAction: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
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
    paddingHorizontal: spacing.md + 2,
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
  contentWrap: {
    flex: 1,
    position: "relative",
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["3xl"],
    gap: spacing.md,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    marginTop: spacing.sm,
  },
  desc: {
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
    gap: spacing.sm + 2,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  taskPill: {
    backgroundColor: colors.infoBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radius.full,
  },
});
