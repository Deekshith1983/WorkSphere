import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  ErrorState,
  StatusBadge,
} from "../../../components";
import { useLocationStatus } from "../../../hooks/useLocationStatus";
import type { AttendanceStackParamList } from "../../../navigation/navigationTypes";
import { isApiError } from "../../../services/apiError";
import {
  attendanceService,
  type AttendanceRecord,
  type TodayAttendanceResponse,
} from "../../../services/attendanceService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { formatHeaderDate, formatTime12h } from "../../../utils/dateUtils";
import { formatShortDate } from "../../../utils/taskUtils";
import { LoadingOverlay } from "../../tasks/components/LoadingOverlay";
import { LocationGateBanner } from "../components/LocationGateBanner";

type Props = NativeStackScreenProps<AttendanceStackParamList, "Attendance">;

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

function formatWorkingHours(hours: number | null | undefined): string {
  if (hours == null || Number.isNaN(hours)) return "0h 00m";
  const whole = Math.floor(hours);
  const mins = Math.round((hours - whole) * 60);
  return `${whole}h ${String(mins).padStart(2, "0")}m`;
}

export function AttendanceScreen({ navigation }: Props) {
  const location = useLocationStatus();

  const [today, setToday] = useState<TodayAttendanceResponse | null>(null);
  const [recent, setRecent] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAttendance = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const [todayRes, historyRes] = await Promise.all([
          attendanceService.getToday(),
          attendanceService.getMyAttendance({ page: 1, limit: 5 }),
          location.checkStatus(),
        ]);
        const todayDate = todayRes.data.date;
        setToday(todayRes.data);
        setRecent(
          historyRes.data.items
            .filter((row) => row.date !== todayDate)
            .slice(0, 4)
        );
      } catch (err) {
        setError(
          isApiError(err) ? err.message : "Unable to load attendance status."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [location.checkStatus]
  );

  useFocusEffect(
    useCallback(() => {
      void loadAttendance(false);
    }, [loadAttendance])
  );

  const record = today?.record ?? null;
  const hasCheckedIn = Boolean(record?.check_in_time);
  const hasCheckedOut = Boolean(record?.check_out_time);
  const checkInText = formatTime12h(record?.check_in_time);
  const checkOutText = formatTime12h(record?.check_out_time);

  // Match site strictly to check-out (when checked out) or check-in (when checked in); "--" before check-in
  const sites = today?.allowed_sites ?? [];
  let siteTitle = "Site";
  let siteValue = "--";
  const refLat = hasCheckedOut
    ? record?.check_out_latitude
    : hasCheckedIn
      ? record?.check_in_latitude
      : null;
  const refLng = hasCheckedOut
    ? record?.check_out_longitude
    : hasCheckedIn
      ? record?.check_in_longitude
      : null;

  if (hasCheckedIn) {
    siteTitle = hasCheckedOut ? "Check-out site" : "Check-in site";
    if (refLat != null && refLng != null && sites.length > 0) {
      let best = sites[0];
      let bestDist = distanceSq(refLat, refLng, best.latitude, best.longitude);
      for (let i = 1; i < sites.length; i += 1) {
        const d = distanceSq(refLat, refLng, sites[i].latitude, sites[i].longitude);
        if (d < bestDist) {
          best = sites[i];
          bestDist = d;
        }
      }
      siteValue = best.label;
    } else {
      siteValue = sites[0]?.label ?? "--";
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle={formatHeaderDate()}
        title="Attendance"
        showNotifications
      />

      <View style={styles.contentWrap}>
        <LoadingOverlay
          visible={loading && !refreshing}
          message="Loading attendance..."
        />

        {error && !loading ? (
          <ErrorState
            message={error}
            onRetry={() => {
              void loadAttendance(false);
            }}
          />
        ) : (
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  void loadAttendance(true);
                }}
                tintColor={colors.teal}
                colors={[colors.teal]}
              />
            }
          >
            {/* Location Permission & GPS Gate */}
            {!location.isReady && location.statusMessage ? (
              <LocationGateBanner
                permissionGranted={location.permissionGranted}
                servicesEnabled={location.servicesEnabled}
                checking={location.checking}
                message={location.statusMessage}
                onAction={() => {
                  void location.requestAndCheck();
                }}
              />
            ) : null}

            {/* Hero Shift Card */}
            <AppCard variant="hero" padding="xl">
              <View style={styles.hoursRow}>
                <View>
                  <AppText variant="caption" color="onInkMuted">
                    Working hours today
                  </AppText>
                  <AppText
                    variant="display"
                    color="onInk"
                    tabularNums
                    style={styles.hours}
                  >
                    {formatWorkingHours(record?.working_hours)}
                  </AppText>
                </View>
                <View style={styles.siteBlock}>
                  <AppText variant="caption" color="onInkMuted">
                    {siteTitle}
                  </AppText>
                  <AppText
                    variant="bodySm"
                    weight="600"
                    color="onInk"
                    numberOfLines={1}
                  >
                    {siteValue}
                  </AppText>
                </View>
              </View>

              {/* Daily Timeline */}
              <View style={styles.timeline}>
                <View style={styles.tlRow}>
                  <View
                    style={
                      hasCheckedIn ? styles.tlIconDone : styles.tlIconPending
                    }
                  >
                    <Ionicons
                      name={hasCheckedIn ? "checkmark" : "log-in-outline"}
                      size={16}
                      color={hasCheckedIn ? colors.onMint : colors.onInkMuted}
                    />
                  </View>
                  <View style={styles.tlText}>
                    <AppText variant="label" color="onInk">
                      {hasCheckedIn ? "Checked in" : "Check in"}
                    </AppText>
                    <AppText variant="caption" color="onInkMuted" tabularNums>
                      {checkInText
                        ? `${checkInText} · Device & GPS verified`
                        : "Required to mark today as Present"}
                    </AppText>
                  </View>
                </View>

                <View style={styles.tlRow}>
                  <View
                    style={
                      hasCheckedOut ? styles.tlIconDone : styles.tlIconPending
                    }
                  >
                    <Ionicons
                      name={hasCheckedOut ? "checkmark" : "log-out-outline"}
                      size={16}
                      color={hasCheckedOut ? colors.onMint : colors.onInkMuted}
                    />
                  </View>
                  <View style={styles.tlText}>
                    <AppText variant="label" color="onInk">
                      {hasCheckedOut ? "Checked out" : "Check out"}
                    </AppText>
                    <AppText variant="caption" color="onInkMuted" tabularNums>
                      {checkOutText
                        ? `${checkOutText} · Completed for today`
                        : hasCheckedIn
                          ? "Location must be enabled"
                          : "Available after check-in today"}
                    </AppText>
                  </View>
                  {!hasCheckedOut ? (
                    <AppText variant="caption" color="onInkMuted">
                      Pending
                    </AppText>
                  ) : null}
                </View>
              </View>

              {/* Contextual Action — strictly disabled until location permission & GPS are active */}
              {!hasCheckedIn ? (
                <AppButton
                  title="Check in now"
                  disabled={!location.isReady}
                  onPress={() => navigation.navigate("CheckIn")}
                  style={styles.cta}
                  leftIcon={
                    <Ionicons
                      name="location"
                      size={sizes.iconSm + 2}
                      color={location.isReady ? colors.onTeal : colors.disabledText}
                    />
                  }
                />
              ) : !hasCheckedOut ? (
                <AppButton
                  title="Check out now"
                  disabled={!location.isReady}
                  onPress={() => navigation.navigate("CheckOut")}
                  style={styles.cta}
                  leftIcon={
                    <Ionicons
                      name="location"
                      size={sizes.iconSm + 2}
                      color={location.isReady ? colors.onTeal : colors.disabledText}
                    />
                  }
                />
              ) : (
                <View style={styles.doneBanner}>
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={colors.mint}
                  />
                  <AppText variant="bodySm" color="mint" weight="600">
                    Attendance completed for today
                  </AppText>
                </View>
              )}
            </AppCard>

            {/* Recent History */}
            <View>
              <View style={styles.sectionHeader}>
                <AppText variant="title" color="text">
                  Recent history
                </AppText>
                <AppButton
                  title="View all"
                  variant="ghost"
                  size="sm"
                  fullWidth={false}
                  onPress={() => navigation.navigate("AttendanceHistory")}
                />
              </View>

              {recent.length === 0 ? (
                <AppCard variant="outlined" padding="lg" style={styles.emptyCard}>
                  <AppText variant="bodySm" color="muted">
                    No attendance records yet.
                  </AppText>
                </AppCard>
              ) : (
                <AppCard variant="elevated" padding="none">
                  {recent.map((row, idx) => {
                    const inText = formatTime12h(row.check_in_time);
                    const outText = formatTime12h(row.check_out_time);
                    const detail = inText
                      ? `${inText}${outText ? ` – ${outText}` : " · No check-out"}`
                      : "No check-in recorded";

                    return (
                      <View
                        key={row.id}
                        style={[
                          styles.historyRow,
                          idx < recent.length - 1
                            ? styles.historyBorder
                            : undefined,
                          row.status === "Absent"
                            ? styles.absentAccent
                            : undefined,
                        ]}
                      >
                        <View style={styles.historyText}>
                          <AppText variant="subtitle" weight="600" color="text">
                            {formatShortDate(row.date)}
                          </AppText>
                          <AppText variant="caption" color="muted" tabularNums>
                            {detail}
                          </AppText>
                        </View>
                        <StatusBadge status={row.status} />
                      </View>
                    );
                  })}
                </AppCard>
              )}
            </View>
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
    gap: spacing.xl,
  },
  topMeta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  divider: {
    height: 1,
    backgroundColor: colors.onInkSubtle,
    marginVertical: spacing.lg,
  },
  hoursRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  hours: {
    marginTop: 2,
  },
  siteBlock: {
    flex: 1,
    alignItems: "flex-end",
  },
  timeline: {
    marginTop: spacing.xl,
    gap: spacing.md + 2,
  },
  tlRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  tlIconDone: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    backgroundColor: colors.mint,
    alignItems: "center",
    justifyContent: "center",
  },
  tlIconPending: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.onInkMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  tlText: {
    flex: 1,
  },
  cta: {
    marginTop: spacing.xl,
  },
  doneBanner: {
    marginTop: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs + 2,
    paddingVertical: spacing.md,
    borderRadius: radius.button,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  emptyCard: {
    alignItems: "center",
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
  },
  historyBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  absentAccent: {
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
  },
  historyText: {
    flex: 1,
    marginRight: spacing.md,
  },
});
