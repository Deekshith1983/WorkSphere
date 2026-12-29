import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppText } from "../../../components";
import { colors, radius, spacing } from "../../../theme";

export type QuickActionKey =
  | "my_tasks"
  | "attendance"
  | "report_issue"
  | "my_issues"
  | "attendance_history";

export interface QuickActionsRowProps {
  hasCheckedIn: boolean;
  hasCheckedOut: boolean;
  onPress: (key: QuickActionKey) => void;
}

export function QuickActionsRow({
  hasCheckedIn,
  hasCheckedOut,
  onPress,
}: QuickActionsRowProps) {
  const attendanceLabel = !hasCheckedIn
    ? "Check In"
    : !hasCheckedOut
      ? "Check Out"
      : "Attendance";

  const actions: Array<{
    key: QuickActionKey;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }> = [
    { key: "my_tasks", label: "My Tasks", icon: "clipboard-outline" },
    { key: "attendance", label: attendanceLabel, icon: "finger-print-outline" },
    { key: "report_issue", label: "Report Issue", icon: "add-circle-outline" },
    { key: "my_issues", label: "My Issues", icon: "warning-outline" },
    { key: "attendance_history", label: "History", icon: "time-outline" },
  ];

  return (
    <View style={styles.section}>
      <AppText variant="title" color="text" style={styles.heading}>
        Quick actions
      </AppText>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {actions.map((action) => (
          <Pressable
            key={action.key}
            onPress={() => onPress(action.key)}
            style={({ pressed }) => [
              styles.chip,
              pressed ? styles.chipPressed : undefined,
            ]}
            accessibilityRole="button"
            accessibilityLabel={action.label}
          >
            <View style={styles.iconCircle}>
              <Ionicons name={action.icon} size={18} color={colors.teal} />
            </View>
            <AppText variant="caption" weight="600" color="text" numberOfLines={1}>
              {action.label}
            </AppText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  heading: {
    paddingHorizontal: 0,
  },
  row: {
    gap: spacing.sm + 2,
    paddingRight: spacing.lg,
  },
  chip: {
    width: 92,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: "center",
    gap: spacing.xs + 2,
  },
  chipPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
});
