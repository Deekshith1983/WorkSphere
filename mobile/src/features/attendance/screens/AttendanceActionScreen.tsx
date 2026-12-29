import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppButton, AppCard, AppText } from "../../../components";
import { useLocationStatus } from "../../../hooks/useLocationStatus";
import { isApiError } from "../../../services/apiError";
import {
  attendanceService,
  type AllowedSite,
} from "../../../services/attendanceService";
import { colors, radius, sizes, spacing } from "../../../theme";
import { getOrCreateDeviceId } from "../../../utils/deviceId";
import { LoadingOverlay } from "../../tasks/components/LoadingOverlay";
import { LocationGateBanner } from "../components/LocationGateBanner";

export interface AttendanceActionScreenProps {
  mode: "check-in" | "check-out";
  onBack: () => void;
}

function mapAttendanceError(err: unknown): string {
  if (isApiError(err)) {
    switch (err.code) {
      case "LOCATION_DISABLED":
        return "Current device location must be enabled to record attendance.";
      case "OUTSIDE_GEOFENCE":
        return err.message || "You are outside the permitted attendance radius.";
      case "DEVICE_MISMATCH":
        return "This phone is not registered to your account. Contact your manager for a device reset.";
      case "ALREADY_CHECKED_IN":
        return "You have already checked in today.";
      case "ALREADY_CHECKED_OUT":
        return "You have already checked out today.";
      case "NOT_CHECKED_IN":
        return "You must check in before checking out today.";
      default:
        return err.message;
    }
  }
  if (err instanceof Error) return err.message;
  return "Unable to record attendance. Please try again.";
}

export function AttendanceActionScreen({
  mode,
  onBack,
}: AttendanceActionScreenProps) {
  const isCheckIn = mode === "check-in";
  const location = useLocationStatus();

  const [sites, setSites] = useState<AllowedSite[]>([]);
  const [loadingSites, setLoadingSites] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [coordsPreview, setCoordsPreview] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadContext = useCallback(async () => {
    setLoadingSites(true);
    try {
      const [todayRes] = await Promise.allSettled([
        attendanceService.getToday(),
        location.checkStatus(),
      ]);
      if (todayRes.status === "fulfilled") {
        setSites(todayRes.value.data.allowed_sites);
      }
    } finally {
      setLoadingSites(false);
    }
  }, [location.checkStatus]);

  useFocusEffect(
    useCallback(() => {
      void loadContext();
    }, [loadContext])
  );

  const handleFetchCoords = async () => {
    setError(null);
    try {
      const c = await location.getCurrentCoordinates();
      setCoordsPreview(c);
      return c;
    } catch (err) {
      setError(mapAttendanceError(err));
      return null;
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const coords = await location.getCurrentCoordinates();
      setCoordsPreview(coords);

      const deviceId = await getOrCreateDeviceId();
      const payload = {
        location_enabled: true,
        latitude: coords.latitude,
        longitude: coords.longitude,
        device_id: deviceId,
      };

      const res = isCheckIn
        ? await attendanceService.checkIn(payload)
        : await attendanceService.checkOut(payload);

      Alert.alert(
        isCheckIn ? "Checked in" : "Checked out",
        `Verified at ${res.data.matched_site.label} (${Math.round(res.data.distance_m)} m away).${
          res.data.is_late ? " Status: Late arrival." : ""
        }`,
        [{ text: "OK", onPress: onBack }]
      );
    } catch (err) {
      setError(mapAttendanceError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={sizes.iconMd} color={colors.ink} />
        </Pressable>
        <AppText variant="title" color="ink">
          {isCheckIn ? "Check In" : "Check Out"}
        </AppText>
        <View style={styles.spacer} />
      </View>

      <View style={styles.contentWrap}>
        <LoadingOverlay
          visible={loadingSites || submitting}
          message={
            submitting
              ? isCheckIn
                ? "Verifying location & checking in..."
                : "Verifying location & checking out..."
              : "Checking attendance sites..."
          }
        />

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          {/* Location gate */}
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
          ) : (
            <View style={styles.readyBanner}>
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={colors.success}
              />
              <AppText variant="bodySm" color="success" weight="600" style={styles.flex}>
                Location permission & GPS are active. Ready to verify.
              </AppText>
            </View>
          )}

          {/* Device & Verification Info */}
          <AppCard variant="elevated" padding="lg" style={styles.card}>
            <AppText variant="title" color="ink">
              Verification checklist
            </AppText>
            <View style={styles.checkRow}>
              <Ionicons
                name="phone-portrait-outline"
                size={18}
                color={colors.teal}
              />
              <AppText variant="bodySm" color="textSecondary" style={styles.flex}>
                Registered device ID will be verified by the server.
              </AppText>
            </View>
            <View style={styles.checkRow}>
              <Ionicons name="navigate-outline" size={18} color={colors.teal} />
              <AppText variant="bodySm" color="textSecondary" style={styles.flex}>
                Must be inside your allowed task or office geofence radius.
              </AppText>
            </View>
          </AppCard>

          {/* Allowed Sites */}
          <AppCard variant="elevated" padding="lg" style={styles.card}>
            <AppText variant="title" color="ink">
              Permitted sites today
            </AppText>
            {sites.length === 0 ? (
              <AppText variant="bodySm" color="muted">
                No site coordinates configured yet. Contact Admin if check-in
                fails.
              </AppText>
            ) : (
              sites.map((site, idx) => (
                <View
                  key={`${site.source}-${site.task_id ?? "office"}-${idx}`}
                  style={[
                    styles.siteRow,
                    idx < sites.length - 1 ? styles.siteBorder : undefined,
                  ]}
                >
                  <View style={styles.siteIcon}>
                    <Ionicons
                      name={
                        site.source === "task"
                          ? "briefcase-outline"
                          : "business-outline"
                      }
                      size={16}
                      color={colors.teal}
                    />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="bodySm" weight="600" color="ink">
                      {site.label}
                    </AppText>
                    <AppText variant="caption" color="muted" tabularNums>
                      {site.latitude.toFixed(4)}, {site.longitude.toFixed(4)} ·{" "}
                      {site.radius_m} m radius
                    </AppText>
                  </View>
                </View>
              ))
            )}
          </AppCard>

          {/* Current GPS Preview */}
          <AppCard variant="outlined" padding="lg" style={styles.card}>
            <View style={styles.gpsHeader}>
              <AppText variant="bodySm" weight="600" color="ink">
                Current GPS reading
              </AppText>
              <AppButton
                title="Refresh GPS"
                variant="ghost"
                size="sm"
                fullWidth={false}
                disabled={!location.isReady || submitting}
                onPress={() => {
                  void handleFetchCoords();
                }}
              />
            </View>
            {coordsPreview ? (
              <AppText variant="caption" color="textSecondary" tabularNums>
                Lat {coordsPreview.latitude.toFixed(5)}, Lng{" "}
                {coordsPreview.longitude.toFixed(5)}
                {coordsPreview.accuracy != null
                  ? ` (±${Math.round(coordsPreview.accuracy)} m)`
                  : ""}
              </AppText>
            ) : (
              <AppText variant="caption" color="muted">
                Coordinates will be captured when you tap{" "}
                {isCheckIn ? "Confirm Check In" : "Confirm Check Out"}.
              </AppText>
            )}
          </AppCard>

          {error ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons
                name="alert-circle-outline"
                size={18}
                color={colors.danger}
              />
              <AppText variant="bodySm" color="danger" style={styles.flex}>
                {error}
              </AppText>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <AppButton
            title={isCheckIn ? "Confirm Check In" : "Confirm Check Out"}
            variant="primary"
            loading={submitting}
            disabled={!location.isReady || submitting}
            onPress={() => {
              void handleSubmit();
            }}
            leftIcon={
              <Ionicons
                name={isCheckIn ? "log-in-outline" : "log-out-outline"}
                size={18}
                color={
                  location.isReady && !submitting
                    ? colors.onTeal
                    : colors.disabledText
                }
              />
            }
          />
        </View>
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
  contentWrap: {
    flex: 1,
    position: "relative",
  },
  scroll: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing["2xl"],
    gap: spacing.lg,
  },
  readyBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.successBg,
    borderWidth: 1,
    borderColor: colors.successBorder,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  card: {
    gap: spacing.sm + 2,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm + 2,
  },
  siteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  siteBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  siteIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.button,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  gpsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.card,
    padding: spacing.md,
  },
  flex: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
});
