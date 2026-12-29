import { useCallback, useState } from "react";
import {
  Alert,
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
  AppText,
  ErrorState,
  PriorityBadge,
  StatusBadge,
  type WorkSphereStatus,
} from "../../../components";
import type { TasksStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import {
  taskService,
  type TaskDetailsResponse,
} from "../../../services/taskService";
import { useAuthStore } from "../../../store/authStore";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatDueLabel } from "../../../utils/dateUtils";
import {
  formatShortDate,
  getDisplayTaskStatus,
  getTaskAccentColor,
  hasCoordinates,
} from "../../../utils/taskUtils";
import { LoadingOverlay } from "../components/LoadingOverlay";
import { RejectionStatusCard } from "../components/RejectionStatusCard";
import { ReviewStatusCard } from "../components/ReviewStatusCard";
import { TaskAttachmentsSection } from "../components/TaskAttachmentsSection";
import { TaskHistoryTimeline } from "../components/TaskHistoryTimeline";
import { TaskLocationCard } from "../components/TaskLocationCard";

type Props = NativeStackScreenProps<TasksStackParamList, "TaskDetails">;

function InfoRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.infoRow, !last ? styles.infoBorder : undefined]}>
      <AppText variant="bodySm" color="muted">
        {label}
      </AppText>
      <AppText variant="bodySm" weight="600" color="text" tabularNums>
        {value}
      </AppText>
    </View>
  );
}

export function TaskDetailsScreen({ navigation, route }: Props) {
  const { taskId, itemType = "task" } = route.params;
  const user = useAuthStore((s) => s.user);

  const [task, setTask] = useState<TaskDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDetails = useCallback(
    async (isRefresh = false) => {
      if (itemType === "issue") {
        setLoading(false);
        setRefreshing(false);
        setError(
          "This item is an assigned issue. View full details in the Issues tab."
        );
        return;
      }

      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const res = await taskService.getTaskDetails(taskId);
        setTask(res.data);
      } catch (err) {
        setError(
          isApiError(err) ? err.message : "Unable to load task details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [taskId, itemType]
  );

  useFocusEffect(
    useCallback(() => {
      void loadDetails(false);
    }, [loadDetails])
  );

  const handleAccept = () => {
    if (!task) return;
    Alert.alert(
      "Accept this task?",
      `You are taking responsibility for "${task.title}". Once started, this task cannot be rejected.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Accept Task",
          onPress: () => {
            void (async () => {
              setActionLoading(true);
              try {
                await taskService.acceptTask(task.id);
                await loadDetails(true);
                Alert.alert(
                  "Task accepted",
                  "The task is now assigned to your active work."
                );
              } catch (err) {
                Alert.alert(
                  "Could not accept task",
                  isApiError(err) ? err.message : "Please try again."
                );
              } finally {
                setActionLoading(false);
              }
            })();
          },
        },
      ]
    );
  };

  const handleStart = async () => {
    if (!task) return;
    setActionLoading(true);
    try {
      await taskService.startTask(task.id);
      await loadDetails(true);
    } catch (err) {
      Alert.alert(
        "Could not start task",
        isApiError(err) ? err.message : "Please try again."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const showOverdue = Boolean(
    task &&
      task.is_overdue &&
      task.status !== "submitted" &&
      task.status !== "approved"
  );
  const displayStatus = task
    ? getDisplayTaskStatus(task.status, task.rejection_status, task.is_overdue)
    : { status: "assigned" as const, label: "Assigned", isOverdue: false };
  const badgeStatus = displayStatus.status as WorkSphereStatus;
  const accentColor = task
    ? getTaskAccentColor(task.status, task.is_overdue)
    : colors.teal;

  const isAssigned = task?.status === "assigned";
  const isRejectionPending = task?.rejection_status === "pending";
  const isRejectionDenied = task?.rejection_status === "denied";
  const isHighPriority = task?.priority === "High";
  const limitReached = Boolean(task?.rejection_summary?.limit_reached);
  const rejectDisabled =
    isHighPriority || isRejectionDenied || limitReached || actionLoading;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      {/* Custom header matching style-referance/task_details/screen.png */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={sizes.iconMd} color={colors.ink} />
        </Pressable>

        <AppText variant="title" color="ink">
          Task Details
        </AppText>

        <View style={styles.headerRight}>
          {task ? <PriorityBadge priority={task.priority} /> : null}
        </View>
      </View>

      <View style={styles.contentWrap}>
        <LoadingOverlay
          visible={(loading && !refreshing) || actionLoading}
          message={actionLoading ? "Updating task..." : "Loading task details..."}
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadDetails(false);
            }}
          />
        ) : task ? (
          <>
            <ScrollView
              contentContainerStyle={styles.scroll}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    void loadDetails(true);
                  }}
                  tintColor={colors.teal}
                  colors={[colors.teal]}
                />
              }
            >
              {/* Top Summary Card */}
              <AppCard
                variant="elevated"
                accentColor={accentColor}
                padding="lg"
                style={styles.summaryCard}
              >
                <View style={styles.summaryTopRow}>
                  <View style={styles.summaryBadges}>
                    <StatusBadge
                      status={badgeStatus}
                      labelOverride={displayStatus.label}
                    />
                    {displayStatus.isOverdue ? (
                      <StatusBadge status="overdue" />
                    ) : null}
                  </View>
                  <AppText
                    variant="caption"
                    color={showOverdue ? "danger" : "muted"}
                    weight={showOverdue ? "600" : "400"}
                    tabularNums
                  >
                    Due {formatDueLabel(task.due_at)}
                  </AppText>
                </View>

                <AppText variant="h2" color="ink" style={styles.taskTitle}>
                  {task.title}
                </AppText>

                {hasCoordinates(task.latitude, task.longitude) ? (
                  <View style={styles.locInline}>
                    <Ionicons
                      name="location-outline"
                      size={15}
                      color={colors.teal}
                    />
                    <AppText
                      variant="caption"
                      color="teal"
                      weight="600"
                      tabularNums
                    >
                      {task.latitude!.toFixed(4)}, {task.longitude!.toFixed(4)}
                      {task.radius_m != null
                        ? ` · ${task.radius_m} m radius`
                        : ""}
                    </AppText>
                  </View>
                ) : null}
              </AppCard>

              {/* Instructions / Description */}
              <AppCard variant="elevated" padding="lg" style={styles.sectionCard}>
                <AppText variant="title" color="ink">
                  Instructions
                </AppText>
                <AppText
                  variant="body"
                  color="textSecondary"
                  style={styles.description}
                >
                  {task.description?.trim()
                    ? task.description
                    : "No additional instructions provided for this task."}
                </AppText>
              </AppCard>

              {/* Schedule & Assignment Info */}
              <AppCard variant="elevated" padding="lg" style={styles.sectionCard}>
                <AppText variant="title" color="ink" style={styles.infoTitle}>
                  Schedule & assignment
                </AppText>
                <InfoRow label="Task ID" value={`#${task.id}`} />
                <InfoRow label="Status" value={displayStatus.label} />
                <InfoRow label="Priority" value={task.priority} />
                <InfoRow
                  label="Start date"
                  value={formatShortDate(task.start_date)}
                />
                <InfoRow
                  label="Deadline"
                  value={formatDueLabel(task.due_at)}
                />
                <InfoRow
                  label="Rejection status"
                  value={
                    task.rejection_status === "none"
                      ? "None"
                      : task.rejection_status === "pending"
                        ? "Rejection Review"
                        : task.rejection_status.charAt(0).toUpperCase() +
                          task.rejection_status.slice(1)
                  }
                  last
                />
              </AppCard>

              {/* Submission & Admin Review Status (In Review / Approved / Changes Requested) */}
              <ReviewStatusCard
                status={task.status}
                updates={task.updates}
                currentUserId={user?.id}
              />

              {/* Rejection Request Status (separate from ordinary progress updates) */}
              <RejectionStatusCard
                rejectionStatus={task.rejection_status}
                summary={task.rejection_summary}
              />

              {/* Location section — shows map preview when coordinates exist, or clear remote notice */}
              {hasCoordinates(task.latitude, task.longitude) ? (
                <TaskLocationCard
                  latitude={task.latitude!}
                  longitude={task.longitude!}
                  radiusM={task.radius_m}
                  label={task.title}
                />
              ) : (
                <AppCard
                  variant="elevated"
                  padding="lg"
                  style={styles.sectionCard}
                >
                  <AppText variant="title" color="ink">
                    Task location
                  </AppText>
                  <View style={styles.noLocRow}>
                    <Ionicons
                      name="globe-outline"
                      size={18}
                      color={colors.teal}
                    />
                    <AppText variant="bodySm" color="muted" style={styles.bannerText}>
                      No specific site location assigned. You can update this task
                      without being at a site geofence.
                    </AppText>
                  </View>
                </AppCard>
              )}

              {/* Attachments */}
              <TaskAttachmentsSection attachments={task.attachments} />

              {/* Chronological History Timeline */}
              <TaskHistoryTimeline
                updates={task.updates}
                currentUserId={user?.id}
              />
            </ScrollView>

            {/* Bottom Sticky Action Bar */}
            {isAssigned && isRejectionPending ? (
              <View style={styles.actionBar}>
                <View style={styles.infoBanner}>
                  <Ionicons
                    name="hourglass-outline"
                    size={18}
                    color={colors.warning}
                  />
                  <AppText
                    variant="bodySm"
                    color="warning"
                    weight="600"
                    style={styles.bannerText}
                  >
                    Rejection Review — Waiting for Manager / Admin decision.
                  </AppText>
                </View>
              </View>
            ) : isAssigned ? (
              <View style={styles.actionBar}>
                {isHighPriority ? (
                  <AppText
                    variant="caption"
                    color="muted"
                    style={styles.disabledHint}
                  >
                    High-priority tasks cannot be rejected.
                  </AppText>
                ) : limitReached ? (
                  <AppText
                    variant="caption"
                    color="danger"
                    style={styles.disabledHint}
                  >
                    Monthly rejection limit reached (
                    {task.rejection_summary?.approved_this_month ?? 1}/
                    {task.rejection_summary?.max_per_month ?? 1} approved this
                    month).
                  </AppText>
                ) : task.rejection_summary ? (
                  <AppText
                    variant="caption"
                    color="muted"
                    style={styles.disabledHint}
                    tabularNums
                  >
                    Approved rejections this month:{" "}
                    {task.rejection_summary.approved_this_month}/
                    {task.rejection_summary.max_per_month}
                  </AppText>
                ) : null}
                <View style={styles.actionRow}>
                  <View style={styles.rejectWrap}>
                    <AppButton
                      title="Reject"
                      variant="outline"
                      disabled={rejectDisabled}
                      onPress={() =>
                        navigation.navigate("RejectionRequest", {
                          taskId: task.id,
                          title: task.title,
                          priority: task.priority,
                          dueAt: task.due_at,
                          approvedThisMonth:
                            task.rejection_summary?.approved_this_month,
                          maxPerMonth: task.rejection_summary?.max_per_month,
                        })
                      }
                    />
                  </View>
                  <View style={styles.acceptWrap}>
                    <AppButton
                      title="Accept task"
                      variant="primary"
                      loading={actionLoading}
                      disabled={actionLoading}
                      onPress={handleAccept}
                      leftIcon={
                        <Ionicons
                          name="checkmark-circle-outline"
                          size={18}
                          color={colors.onTeal}
                        />
                      }
                    />
                  </View>
                </View>
              </View>
            ) : task.status === "accepted" ? (
              /* Reject option is completely removed once task leaves assigned */
              <View style={styles.actionBar}>
                <AppButton
                  title="Start task"
                  variant="primary"
                  loading={actionLoading}
                  disabled={actionLoading}
                  onPress={() => {
                    void handleStart();
                  }}
                  leftIcon={
                    <Ionicons
                      name="play-outline"
                      size={18}
                      color={colors.onTeal}
                    />
                  }
                />
              </View>
            ) : task.status === "in_progress" ? (
              /* Reject option is completely removed once task is in progress */
              <View style={styles.actionBar}>
                <View style={styles.actionRow}>
                  <View style={styles.flexOne}>
                    <AppButton
                      title="Add update"
                      variant="outline"
                      onPress={() =>
                        navigation.navigate("TaskProgress", { taskId: task.id })
                      }
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <AppButton
                      title="Submit work"
                      variant="primary"
                      onPress={() =>
                        navigation.navigate("TaskSubmission", {
                          taskId: task.id,
                        })
                      }
                    />
                  </View>
                </View>
              </View>
            ) : task.status === "submitted" ? (
              <View style={styles.actionBar}>
                <View style={styles.reviewBanner}>
                  <Ionicons
                    name="checkmark-done-outline"
                    size={18}
                    color={colors.teal}
                  />
                  <AppText
                    variant="bodySm"
                    color="teal"
                    weight="600"
                    style={styles.bannerText}
                  >
                    In Review — Submitted and awaiting Manager / Admin approval.
                  </AppText>
                </View>
              </View>
            ) : task.status === "approved" ? (
              <View style={styles.actionBar}>
                <View style={styles.completedBanner}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={colors.success}
                  />
                  <AppText
                    variant="bodySm"
                    color="success"
                    weight="600"
                    style={styles.bannerText}
                  >
                    Completed — Approved by Manager / Admin.
                  </AppText>
                </View>
              </View>
            ) : null}
          </>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.button,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  headerRight: {
    minWidth: 40,
    alignItems: "flex-end",
  },
  contentWrap: {
    flex: 1,
    position: "relative",
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["2xl"],
    gap: spacing.lg,
  },
  summaryCard: {
    gap: spacing.sm + 2,
  },
  summaryTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  summaryBadges: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs + 2,
    flexShrink: 1,
  },
  taskTitle: {
    marginTop: spacing.xs,
  },
  locInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  sectionCard: {
    gap: spacing.sm,
  },
  description: {
    lineHeight: 22,
  },
  infoTitle: {
    marginBottom: spacing.xs,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm + 2,
  },
  infoBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  actionBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: spacing.xs + 2,
  },
  disabledHint: {
    textAlign: "center",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  rejectWrap: {
    flex: 0.4,
  },
  acceptWrap: {
    flex: 0.6,
  },
  flexOne: {
    flex: 1,
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.warningBg,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    borderRadius: radius.button,
    padding: spacing.md,
  },
  reviewBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.tealSoft,
    borderWidth: 1,
    borderColor: colors.mintBorder,
    borderRadius: radius.button,
    padding: spacing.md,
  },
  completedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.successBg,
    borderWidth: 1,
    borderColor: colors.successBorder,
    borderRadius: radius.button,
    padding: spacing.md,
  },
  bannerText: {
    flex: 1,
  },
  noLocRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
});
