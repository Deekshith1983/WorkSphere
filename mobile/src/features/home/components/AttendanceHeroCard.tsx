import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppButton, AppCard, AppText } from "../../../components";
import type { TodayAttendanceResponse } from "../../../services/attendanceService";
import type { MyTaskItem } from "../../../services/taskService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatDueLabel, formatTime12h } from "../../../utils/dateUtils";

export interface AttendanceHeroCardProps {
  data: TodayAttendanceResponse | null;
  loading: boolean;
  error: string | null;
  heroTask: MyTaskItem | null;
  allTasks?: MyTaskItem[];
  onRetry: () => void;
  onCheckIn: () => void;
  onCheckOut: () => void;
  onOpenTask: (task: MyTaskItem) => void;
  onOpenTaskProgress?: (task: MyTaskItem) => void;
}

const STATUS_DOT_COLOR: Record<string, string> = {
  Present: "#6EE7B7",
  Absent: "#FCA5A5",
};

function distanceSq(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = lat1 - lat2;
  const dLon = lon1 - lon2;
  return dLat * dLat + dLon * dLon;
}

export function AttendanceHeroCard({
  data,
  loading,
  error,
  heroTask,
  allTasks = [],
  onRetry,
  onCheckIn,
  onCheckOut,
  onOpenTask,
  onOpenTaskProgress,
}: AttendanceHeroCardProps) {
  if (loading && !data) {
    return (
      <AppCard variant="hero" padding="xl" style={styles.stateCard}>
        <ActivityIndicator size="small" color={colors.mint} />
        <AppText variant="bodySm" color="onInkMuted" style={styles.stateText}>
          Loading today's attendance...
        </AppText>
      </AppCard>
    );
  }

  if (error && !data) {
    return (
      <AppCard variant="hero" padding="xl" style={styles.stateCard}>
        <Ionicons name="cloud-offline-outline" size={24} color={colors.mint} />
        <AppText variant="bodySm" color="onInk" style={styles.stateText}>
          {error}
        </AppText>
        <AppButton
          title="Retry"
          size="sm"
          fullWidth={false}
          onPress={onRetry}
          style={styles.retryBtn}
        />
      </AppCard>
    );
  }

  const status = data?.status ?? "Absent";
  const record = data?.record;
  const checkInText = formatTime12h(record?.check_in_time);
  const checkOutText = formatTime12h(record?.check_out_time);
  const isLate = Boolean(record?.is_late);

  const hasCheckedIn = Boolean(record?.check_in_time);
  const hasCheckedOut = Boolean(record?.check_out_time);

  // Pick the site closest to check-out coordinates (if checked out) or check-in coordinates
  const refLat = hasCheckedOut
    ? record?.check_out_latitude
    : record?.check_in_latitude;
  const refLng = hasCheckedOut
    ? record?.check_out_longitude
    : record?.check_in_longitude;

  const sites = data?.allowed_sites ?? [];
  let matchedSite = sites[0] ?? null;
  if (
    hasCheckedIn &&
    refLat != null &&
    refLng != null &&
    sites.length > 0
  ) {
    let best = sites[0];
    let bestDist = distanceSq(refLat, refLng, best.latitude, best.longitude);
    for (let i = 1; i < sites.length; i += 1) {
      const d = distanceSq(refLat, refLng, sites[i].latitude, sites[i].longitude);
      if (d < bestDist) {
        best = sites[i];
        bestDist = d;
      }
    }
    matchedSite = best;
  }

  const siteSectionLabel = hasCheckedOut
    ? "Check-out site"
    : hasCheckedIn
      ? "Check-in site"
      : "Today's site";
  const checkInSiteLabel = matchedSite?.label ?? "No site assigned";

  // Match the button strictly to the displayed site's task when present
  const siteLinkedTask =
    matchedSite?.task_id != null
      ? allTasks.find(
          (t) => t.item_type === "task" && t.id === matchedSite!.task_id
        ) ?? null
      : null;
  const targetTask = siteLinkedTask ?? heroTask;

  const taskCtaLabel = hasCheckedOut
    ? "Submit update"
    : targetTask?.status === "in_progress"
      ? "Continue task"
      : "Start task";

  const primaryAction = !hasCheckedIn
    ? { label: "Check in", icon: "log-in-outline" as const, onPress: onCheckIn }
    : targetTask
      ? {
          label: taskCtaLabel,
          icon: "arrow-forward" as const,
          onPress: () =>
            hasCheckedOut && onOpenTaskProgress
              ? onOpenTaskProgress(targetTask)
              : onOpenTask(targetTask),
        }
      : !hasCheckedOut
        ? {
            label: "Check out",
            icon: "log-out-outline" as const,
            onPress: onCheckOut,
          }
        : null;

  return (
    <AppCard variant="hero" padding="xl">
      <View style={styles.topRow}>
        <View style={styles.statusPill}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: STATUS_DOT_COLOR[status] ?? colors.mint },
            ]}
          />
          <AppText variant="caption" color="mint" weight="600" tabularNums>
            {status}
            {checkInText ? ` · ${checkInText}` : ""}
          </AppText>
        </View>

        {isLate ? (
          <View style={styles.lateBadge}>
            <AppText variant="caption" weight="700" style={styles.lateText}>
              Late
            </AppText>
          </View>
        ) : checkOutText ? (
          <AppText variant="caption" color="onInkMuted" tabularNums>
            Out {checkOutText}
          </AppText>
        ) : null}
      </View>

      <View style={styles.timesRow}>
        <View style={styles.timeItem}>
          <AppText variant="caption" color="onInkMuted">
            Check-in
          </AppText>
          <AppText variant="bodySm" weight="600" color="onInk" tabularNums>
            {checkInText ?? "—"}
          </AppText>
        </View>
        <View style={styles.timeDivider} />
        <View style={styles.timeItem}>
          <AppText variant="caption" color="onInkMuted">
            Check-out
          </AppText>
          <AppText variant="bodySm" weight="600" color="onInk" tabularNums>
            {checkOutText ?? "—"}
          </AppText>
        </View>
      </View>

      <View style={styles.focusBlock}>
        <AppText variant="caption" color="mint">
          {siteSectionLabel}
        </AppText>
        <AppText variant="h2" color="onInk" numberOfLines={2}>
          {checkInSiteLabel}
        </AppText>
        {targetTask ? (
          <AppText variant="bodySm" color="onInkMuted" numberOfLines={1} tabularNums>
            Due {formatDueLabel(targetTask.due_at)}
          </AppText>
        ) : (
          <AppText variant="bodySm" color="onInkMuted">
            {data?.attendance_required
              ? "Attendance is required today."
              : "No active task requires attendance today."}
          </AppText>
        )}
      </View>

      {primaryAction ? (
        <AppButton
          title={primaryAction.label}
          onPress={primaryAction.onPress}
          rightIcon={
            <Ionicons
              name={primaryAction.icon}
              size={sizes.iconSm + 2}
              color={colors.onTeal}
            />
          }
          style={styles.cta}
        />
      ) : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  stateCard: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    minHeight: 170,
  },
  stateText: {
    textAlign: "center",
  },
  retryBtn: {
    marginTop: spacing.xs,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.onInkSubtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: radius.full,
    gap: spacing.xs + 2,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: radius.full,
  },
  lateBadge: {
    backgroundColor: "rgba(239, 68, 68, 0.25)",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: "rgba(252, 165, 165, 0.45)",
  },
  lateText: {
    color: "#FECACA",
  },
  timesRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.card,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    gap: spacing.md,
  },
  timeItem: {
    flex: 1,
    gap: 2,
  },
  timeDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  focusBlock: {
    marginTop: spacing.md,
    gap: 3,
  },
  cta: {
    marginTop: spacing.lg,
  },
});
