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
  StepDots,
  type WorkSphereStatus,
} from "../../../components";
import type { IssuesStackParamList } from "../../../navigation/navigationTypes";
import { colors, radius, sizes, spacing } from "../../../theme";

type Props = NativeStackScreenProps<IssuesStackParamList, "MyIssues">;

interface PreviewIssue {
  id: number;
  title: string;
  subtitle: string;
  when: string;
  status: WorkSphereStatus;
  accent: string;
  stepsDone: number;
}

const PREVIEW_ISSUES: PreviewIssue[] = [
  {
    id: 201,
    title: "Coolant Valve Leak",
    subtitle: "Assigned · North Yard",
    when: "2h ago",
    status: "assigned",
    accent: colors.info,
    stepsDone: 2,
  },
  {
    id: 202,
    title: "Gauge Calibration Drift",
    subtitle: "Pending review · Block B",
    when: "Yesterday",
    status: "reported",
    accent: colors.warning,
    stepsDone: 1,
  },
  {
    id: 203,
    title: "Intake Louver Jammed",
    subtitle: "Completed · East Grid",
    when: "24 Dec",
    status: "completed",
    accent: colors.success,
    stepsDone: 4,
  },
];

export function MyIssuesScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <AppHeader
        subtitle={`${PREVIEW_ISSUES.length} reported issues`}
        title="My Issues"
        showNotifications
        unreadCount={2}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <AppButton
          title="Report new issue"
          onPress={() => navigation.navigate("ReportIssue")}
          leftIcon={<Ionicons name="add" size={sizes.iconMd} color={colors.onTeal} />}
        />

        {PREVIEW_ISSUES.map((issue) => (
            <AppCard
              key={issue.id}
              variant="elevated"
              accentColor={issue.accent}
              onPress={() => navigation.navigate("IssueDetails", { issueId: issue.id })}
            >
              <View style={styles.row}>
                <View style={styles.thumb}>
                  <Ionicons name="image-outline" size={22} color={colors.muted} />
                </View>

                <View style={styles.info}>
                  <View style={styles.topRow}>
                    <StatusBadge status={issue.status} />
                    <AppText variant="caption" color="muted" tabularNums>
                      {issue.when}
                    </AppText>
                  </View>

                  <AppText variant="subtitle" weight="700" color="text" style={styles.title}>
                    {issue.title}
                  </AppText>

                  <View style={styles.bottomRow}>
                    <AppText variant="caption" color="muted" numberOfLines={1} style={styles.sub}>
                      {issue.subtitle}
                    </AppText>
                    <StepDots total={4} completed={issue.stepsDone} activeColor={issue.accent} />
                  </View>
                </View>
              </View>
            </AppCard>
        ))}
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
    gap: spacing.md + 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radius.input,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    flex: 1,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    marginTop: spacing.xs + 2,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xs + 2,
    gap: spacing.sm,
  },
  sub: {
    flex: 1,
  },
});
