import { ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  StatusBadge,
  StepDots,
} from "../../../components";
import type { MainTabParamList } from "../../../navigation/navigationTypes";
import { colors, radius, sizes, spacing } from "../../../theme";

export function DashboardScreen() {
  const tabNav = useNavigation<BottomTabNavigationProp<MainTabParamList>>();

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle="Tue, 29 Dec"
        title="Employee Dashboard"
        showNotifications
        unreadCount={2}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Signature Ink "Now" Hero Card */}
        <AppCard variant="hero" padding="xl">
            <View style={styles.heroTopRow}>
              <View style={styles.statusPill}>
                <View style={styles.mintDot} />
                <AppText variant="caption" color="mint" tabularNums>
                  Checked in · 08:52 AM
                </AppText>
              </View>
              <AppText variant="caption" color="onInkMuted" tabularNums>
                40 m from site
              </AppText>
            </View>

            <AppText variant="caption" color="mint" style={styles.nowLabel}>
              Now
            </AppText>
            <AppText variant="h2" color="onInk" style={styles.heroTitle}>
              HVAC Compressor Inspection
            </AppText>
            <AppText variant="bodySm" color="onInkMuted" style={styles.heroSub}>
              Sector 4 Substation · Due 4:00 PM
            </AppText>

            <AppButton
              title="Continue task"
              onPress={() =>
                tabNav.navigate("TasksTab", {
                  screen: "TaskDetails",
                  params: { taskId: 1, itemType: "task" },
                })
              }
              rightIcon={
                <Ionicons
                  name="arrow-forward"
                  size={sizes.iconSm + 2}
                  color={colors.onTeal}
                />
              }
              style={styles.heroBtn}
            />
          </AppCard>

        {/* Sentence-style Summary Card */}
        <AppCard variant="outlined" padding="lg" style={styles.summaryCard}>
            <AppText variant="body" color="text" style={styles.summaryText}>
              You have{" "}
              <AppText variant="body" weight="700" color="ink" tabularNums>
                4 tasks
              </AppText>{" "}
              today —{" "}
              <AppText variant="body" weight="700" color="danger" tabularNums>
                1 overdue
              </AppText>
              ,{" "}
              <AppText variant="body" weight="700" color="info" tabularNums>
                2 active
              </AppText>
              , and{" "}
              <AppText variant="body" weight="700" color="success" tabularNums>
                1 submitted
              </AppText>
              .
            </AppText>
          </AppCard>

        {/* Today's Tasks Section */}
        <View>
          <View style={styles.sectionHeader}>
            <AppText variant="title" color="text">
              Today’s tasks
            </AppText>
            <AppButton
              title="View all"
              variant="ghost"
              size="sm"
              fullWidth={false}
              onPress={() => tabNav.navigate("TasksTab", { screen: "MyTasks" })}
              rightIcon={
                <Ionicons
                  name="chevron-forward"
                  size={sizes.iconSm}
                  color={colors.teal}
                />
              }
            />
          </View>

          <AppCard
            variant="elevated"
            accentColor={colors.danger}
            onPress={() =>
              tabNav.navigate("TasksTab", {
                screen: "TaskDetails",
                params: { taskId: 2, itemType: "task" },
              })
            }
            style={styles.taskCard}
          >
            <View style={styles.cardTopRow}>
              <StatusBadge status="overdue" />
              <AppText variant="caption" color="muted" tabularNums>
                Due Yesterday
              </AppText>
            </View>
            <AppText variant="subtitle" weight="700" color="text" style={styles.cardTitle}>
              Generator Oil Level Check
            </AppText>
            <View style={styles.cardBottomRow}>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color={colors.muted} />
                <AppText variant="caption" color="muted" style={styles.locationText}>
                  North Yard Depot
                </AppText>
              </View>
              <StepDots total={3} completed={2} activeColor={colors.danger} />
            </View>
          </AppCard>

          <AppCard
            variant="elevated"
            accentColor={colors.info}
            onPress={() =>
              tabNav.navigate("TasksTab", {
                screen: "TaskDetails",
                params: { taskId: 1, itemType: "task" },
              })
            }
          >
            <View style={styles.cardTopRow}>
              <StatusBadge status="in_progress" />
              <AppText variant="caption" color="muted" tabularNums>
                Due 4:00 PM
              </AppText>
            </View>
            <AppText variant="subtitle" weight="700" color="text" style={styles.cardTitle}>
              HVAC Compressor Inspection
            </AppText>
            <View style={styles.cardBottomRow}>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color={colors.muted} />
                <AppText variant="caption" color="muted" style={styles.locationText}>
                  Sector 4 Substation
                </AppText>
              </View>
              <StepDots total={3} completed={2} activeColor={colors.success} />
            </View>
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
    gap: spacing.lg,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  mintDot: {
    width: 7,
    height: 7,
    borderRadius: radius.full,
    backgroundColor: colors.mint,
  },
  nowLabel: {
    marginTop: spacing.lg,
  },
  heroTitle: {
    marginTop: spacing.xs,
  },
  heroSub: {
    marginTop: spacing.xs,
  },
  heroBtn: {
    marginTop: spacing.lg,
  },
  summaryCard: {
    backgroundColor: colors.surface,
  },
  summaryText: {
    lineHeight: 23,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  taskCard: {
    marginBottom: spacing.md,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    marginTop: spacing.sm + 2,
  },
  cardBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  locationText: {
    marginLeft: 2,
  },
});
