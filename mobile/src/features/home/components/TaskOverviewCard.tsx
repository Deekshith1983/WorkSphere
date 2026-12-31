import { Pressable, StyleSheet, View } from "react-native";

import { AppButton, AppCard, AppText, Skeleton } from "../../../components";
import { colors, radius, spacing } from "../../../theme";
import type { TaskCounts } from "../types/dashboard.types";

export interface TaskOverviewCardProps {
  counts: TaskCounts;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectFilter: (filter: {
    statusFilter?: string;
    overdueOnly?: boolean;
  }) => void;
}

interface StatTile {
  label: string;
  count: number;
  color: string;
  bg: string;
  filter: { statusFilter?: string; overdueOnly?: boolean };
}

export function TaskOverviewCard({
  counts,
  loading,
  error,
  onRetry,
  onSelectFilter,
}: TaskOverviewCardProps) {
  if (loading && counts.total === 0) {
    return (
      <AppCard variant="outlined" padding="lg" style={{ gap: spacing.md }}>
        <Skeleton width="45%" height={16} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
          <Skeleton width="48%" height={56} borderRadius={10} />
          <Skeleton width="48%" height={56} borderRadius={10} />
          <Skeleton width="48%" height={56} borderRadius={10} />
          <Skeleton width="48%" height={56} borderRadius={10} />
        </View>
      </AppCard>
    );
  }

  if (error) {
    return (
      <AppCard variant="outlined" padding="lg" style={styles.stateCard}>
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
    );
  }

  const tiles: StatTile[] = [
    {
      label: "Assigned",
      count: counts.assigned,
      color: colors.ink,
      bg: colors.surfaceMuted,
      filter: { statusFilter: "assigned" },
    },
    {
      label: "Accepted",
      count: counts.accepted,
      color: colors.teal,
      bg: "#ECFDF5",
      filter: { statusFilter: "accepted" },
    },
    {
      label: "In progress",
      count: counts.in_progress,
      color: colors.info,
      bg: colors.infoBg,
      filter: { statusFilter: "in_progress" },
    },
    {
      label: "Submitted",
      count: counts.submitted,
      color: colors.success,
      bg: colors.successBg,
      filter: { statusFilter: "submitted" },
    },
    {
      label: "Overdue",
      count: counts.overdue,
      color: colors.danger,
      bg: colors.dangerBg,
      filter: { overdueOnly: true },
    },
  ];

  return (
    <AppCard variant="outlined" padding="lg" style={styles.card}>
      <AppText variant="body" color="text" style={styles.summary}>
        You have{" "}
        <AppText variant="body" weight="700" color="ink" tabularNums>
          {counts.total} {counts.total === 1 ? "task" : "tasks"}
        </AppText>{" "}
        —{" "}
        <AppText variant="body" weight="700" color="danger" tabularNums>
          {counts.overdue} overdue
        </AppText>
        ,{" "}
        <AppText variant="body" weight="700" color="info" tabularNums>
          {counts.in_progress} active
        </AppText>
        , and{" "}
        <AppText variant="body" weight="700" color="success" tabularNums>
          {counts.submitted} submitted
        </AppText>
        .
      </AppText>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  stateCard: {
    alignItems: "center",
    gap: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  summary: {
    lineHeight: 22,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  tile: {
    flexGrow: 1,
    minWidth: "17%",
    borderRadius: radius.button,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.xs + 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
});
