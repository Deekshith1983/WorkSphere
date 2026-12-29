import { ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  StatusBadge,
} from "../../../components";
import type { AttendanceStackParamList } from "../../../navigation/navigationTypes";
import { colors, radius, sizes, spacing } from "../../../theme";

type Props = NativeStackScreenProps<AttendanceStackParamList, "Attendance">;

const RECENT_HISTORY = [
  { date: "Mon, 28 Dec", detail: "No check-in recorded", status: "Absent" as const },
  { date: "Sun, 27 Dec", detail: "In 09:10 AM · Late · No check-out", status: "Incomplete" as const },
  { date: "Sat, 26 Dec", detail: "08:48 AM – 05:33 PM · 8.75h", status: "Present" as const },
  { date: "Fri, 25 Dec", detail: "08:55 AM – 05:25 PM · 8.50h", status: "Present" as const },
];

export function AttendanceScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle="Tue, 29 Dec"
        title="Attendance"
        showNotifications
        unreadCount={2}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Shift Card (Location + Device binding verified; NO selfie required) */}
        <AppCard variant="hero" padding="xl">
            <View style={styles.topMeta}>
              <View style={styles.locRow}>
                <Ionicons name="navigate-outline" size={14} color={colors.mint} />
                <AppText variant="caption" color="mint" tabularNums>
                  40 m away, inside range
                </AppText>
              </View>
              <AppText variant="caption" color="onInkMuted" tabularNums>
                100 m limit
              </AppText>
            </View>

            <View style={styles.divider} />

            <View style={styles.hoursRow}>
              <View>
                <AppText variant="caption" color="onInkMuted">
                  Working hours today
                </AppText>
                <AppText variant="display" color="onInk" tabularNums style={styles.hours}>
                  6h 14m
                </AppText>
              </View>
              <View style={styles.siteBlock}>
                <AppText variant="caption" color="onInkMuted">
                  Site
                </AppText>
                <AppText variant="bodySm" weight="600" color="onInk">
                  Sector 4 Substation
                </AppText>
              </View>
            </View>

            {/* Timeline rows */}
            <View style={styles.timeline}>
              <View style={styles.tlRow}>
                <View style={styles.tlIconDone}>
                  <Ionicons name="checkmark" size={16} color={colors.onMint} />
                </View>
                <View style={styles.tlText}>
                  <AppText variant="label" color="onInk">
                    Checked in
                  </AppText>
                  <AppText variant="caption" color="onInkMuted" tabularNums>
                    08:52 AM · Device & GPS verified
                  </AppText>
                </View>
                <StatusBadge status="in_time" />
              </View>

              <View style={styles.tlRow}>
                <View style={styles.tlIconPending}>
                  <Ionicons name="log-out-outline" size={16} color={colors.onInkMuted} />
                </View>
                <View style={styles.tlText}>
                  <AppText variant="label" color="onInk">
                    Check out
                  </AppText>
                  <AppText variant="caption" color="onInkMuted">
                    Location must remain enabled
                  </AppText>
                </View>
                <AppText variant="caption" color="onInkMuted">
                  Pending
                </AppText>
              </View>
            </View>

            <AppButton
              title="Check out now"
              onPress={() => navigation.navigate("CheckOut")}
              style={styles.cta}
              leftIcon={
                <Ionicons name="location" size={sizes.iconSm + 2} color={colors.onTeal} />
              }
            />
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

          <AppCard variant="elevated" padding="none">
            {RECENT_HISTORY.map((row, idx) => (
              <View
                key={row.date}
                style={[
                  styles.historyRow,
                  idx < RECENT_HISTORY.length - 1 ? styles.historyBorder : undefined,
                  row.status === "Absent" ? styles.absentAccent : undefined,
                ]}
              >
                <View style={styles.historyText}>
                  <AppText variant="subtitle" weight="600" color="text">
                    {row.date}
                  </AppText>
                  <AppText variant="caption" color="muted" tabularNums>
                    {row.detail}
                  </AppText>
                </View>
                <StatusBadge status={row.status} />
              </View>
            ))}
          </AppCard>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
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
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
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
  },
  hours: {
    marginTop: 2,
  },
  siteBlock: {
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
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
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
