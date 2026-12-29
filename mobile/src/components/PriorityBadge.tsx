import { StyleSheet, View } from "react-native";

import { colors, radius, spacing } from "../theme";
import { AppText } from "./AppText";

export type PriorityLevel = "High" | "Medium" | "Low";

const PRIORITY_MAP: Record<
  PriorityLevel,
  { bg: string; border: string; text: keyof typeof colors }
> = {
  High: {
    bg: colors.dangerBg,
    border: colors.dangerBorder,
    text: "danger",
  },
  Medium: {
    bg: colors.warningBg,
    border: colors.warningBorder,
    text: "warning",
  },
  Low: {
    bg: colors.neutralStatusBg,
    border: colors.neutralStatusBorder,
    text: "neutralStatus",
  },
};

export interface PriorityBadgeProps {
  priority: PriorityLevel;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  const cfg = PRIORITY_MAP[priority];

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Priority: ${priority}`}
      style={[
        styles.pill,
        { backgroundColor: cfg.bg, borderColor: cfg.border },
      ]}
    >
      <AppText variant="caption" weight="600" color={cfg.text}>
        {priority}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
  },
});
