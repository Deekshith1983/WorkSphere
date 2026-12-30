import { useCallback, useState } from "react";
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
  AppCard,
  AppText,
  EmptyState,
  ErrorState,
  StatusBadge,
} from "../../../components";
import type { AttendanceStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import {
  attendanceService,
  type AttendanceRecord,
} from "../../../services/attendanceService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatTime12h } from "../../../utils/dateUtils";
import { formatShortDate } from "../../../utils/taskUtils";
import { LoadingOverlay } from "../../tasks/components/LoadingOverlay";

type Props = NativeStackScreenProps<
  AttendanceStackParamList,
  "AttendanceHistory"
>;

type DateFilterKey = "all" | "yesterday" | "week" | "month";

const FILTER_CHIPS: Array<{ key: DateFilterKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "yesterday", label: "Yesterday" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
];

function toYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function getDateRange(filter: DateFilterKey): {
  from_date?: string;
  to_date?: string;
} {
  const now = new Date();
  if (filter === "yesterday") {
    const y = new Date(now);
    y.setDate(now.getDate() - 1);
    const d = toYmd(y);
    return { from_date: d, to_date: d };
  }
  if (filter === "week") {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);
    const end = new Date(now);
    end.setDate(now.getDate() - 1);
    return { from_date: toYmd(start), to_date: toYmd(end) };
  }
  if (filter === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now);
    end.setDate(now.getDate() - 1);
    return { from_date: toYmd(start), to_date: toYmd(end) };
  }
  return {};
}

export function AttendanceHistoryScreen({ navigation }: Props) {
  const [filter, setFilter] = useState<DateFilterKey>("all");
  const [items, setItems] = useState<AttendanceRecord[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(
    async (activeFilter: DateFilterKey, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const range = getDateRange(activeFilter);
        const [todayRes, res] = await Promise.all([
          attendanceService.getToday(),
          attendanceService.getMyAttendance({
            ...range,
            page: 1,
            limit: 50,
          }),
        ]);
        const todayDate = todayRes.data.date;
        setItems(res.data.items.filter((row) => row.date !== todayDate));
      } catch (err) {
        setError(
          isApiError(err) ? err.message : "Unable to load attendance history."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useFocusEffect(
    useCallback(() => {
      void loadHistory(filter, false);
    }, [filter, loadHistory])
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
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
          Attendance History
        </AppText>
        <View style={styles.spacer} />
      </View>

      {/* Date Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_CHIPS.map((chip) => {
          const active = filter === chip.key;
          return (
            <Pressable
              key={chip.key}
              onPress={() => setFilter(chip.key)}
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
                {chip.label}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.contentWrap}>
        <LoadingOverlay
          visible={loading && !refreshing}
          message="Loading history..."
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadHistory(filter, false);
            }}
          />
        ) : !loading && items.length === 0 ? (
          <EmptyState
            title="No attendance records"
            message="No attendance records found for the selected period."
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void loadHistory(filter, true);
                }}
                tintColor={colors.teal}
                colors={[colors.teal]}
              />
            }
          >
            {items.map((row) => {
              const isExpanded = expandedId === row.id;
              const inTime = formatTime12h(row.check_in_time);
              const outTime = formatTime12h(row.check_out_time);

              return (
                <Pressable
                  key={row.id}
                  onPress={() =>
                    setExpandedId((prev) => (prev === row.id ? null : row.id))
                  }
                >
                  <AppCard
                    variant="elevated"
                    accentColor={
                      row.status === "Present"
                        ? colors.success
                        : row.status === "Incomplete"
                          ? colors.warning
                          : colors.danger
                    }
                    padding="lg"
                    style={styles.card}
                  >
                    <View style={styles.rowTop}>
                      <View style={styles.flex}>
                        <AppText variant="subtitle" weight="700" color="ink">
                          {formatShortDate(row.date)}
                        </AppText>
                        <AppText variant="caption" color="muted" tabularNums>
                          {inTime ? `In ${inTime}` : "No check-in"}
                          {outTime ? ` · Out ${outTime}` : ""}
                        </AppText>
                      </View>
                      <View style={styles.badges}>
                        <StatusBadge status={row.status} />
                      </View>
                    </View>

                    {isExpanded ? (
                      <View style={styles.details}>
                        <View style={styles.detailRow}>
                          <AppText variant="caption" color="muted">
                            Working hours
                          </AppText>
                          <AppText
                            variant="caption"
                            weight="600"
                            color="text"
                            tabularNums
                          >
                            {row.working_hours != null
                              ? `${row.working_hours} hrs`
                              : "—"}
                          </AppText>
                        </View>
                        {row.check_in_latitude != null &&
                        row.check_in_longitude != null ? (
                          <View style={styles.detailRow}>
                            <AppText variant="caption" color="muted">
                              Check-in GPS
                            </AppText>
                            <AppText
                              variant="caption"
                              weight="600"
                              color="text"
                              tabularNums
                            >
                              {row.check_in_latitude.toFixed(4)},{" "}
                              {row.check_in_longitude.toFixed(4)}
                            </AppText>
                          </View>
                        ) : null}
                        {row.check_out_latitude != null &&
                        row.check_out_longitude != null ? (
                          <View style={styles.detailRow}>
                            <AppText variant="caption" color="muted">
                              Check-out GPS
                            </AppText>
                            <AppText
                              variant="caption"
                              weight="600"
                              color="text"
                              tabularNums
                            >
                              {row.check_out_latitude.toFixed(4)},{" "}
                              {row.check_out_longitude.toFixed(4)}
                            </AppText>
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </AppCard>
                </Pressable>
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
  spacer: {
    width: 40,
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
  card: {
    gap: spacing.sm,
  },
  rowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  badges: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  details: {
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    gap: spacing.xs + 2,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
